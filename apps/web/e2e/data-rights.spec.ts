import { readFile } from 'node:fs/promises';
import { expect, test, type Download, type Page } from '@playwright/test';
import { createInvites } from './support/create-invites.ts';
import {
  expectNoAccessibilityViolations,
  startAndSignIn,
  uniqueEmail,
} from './support/onboarding-flow.ts';
import { signUpToToday } from './support/screening-flow.ts';

// Needs the local stack: the seed script for invites, the fake auth server and the database.
test.skip(!!process.env.PLAYWRIGHT_BASE_URL, 'needs the local stack with the seed script');

const JOURNEY_TIMEOUT_MS = 120_000;
const EXPORT_FILES = 2;
const JSON_FILE_NAME = 'stamina-export.json';
const CSV_FILE_NAME = 'stamina-logs.csv';
/** The first cells of the Logs CSV's header row. */
const CSV_HEADER_START = 'kind,logged_at,date,session_id';

/** Opens Settings → Your data from the Settings screen, the way a person does. */
async function openYourData(page: Page) {
  await page.goto('/settings');
  await page.getByTestId('settings-data-link').click();
  await expect(page).toHaveURL(/\/settings\/data$/);
  await expect(page.getByRole('heading', { name: 'Your data', level: 1 })).toBeVisible();
}

/** Taps Export and returns what was downloaded, by file name. */
async function exportFiles(page: Page): Promise<Record<string, string>> {
  const downloads: Download[] = [];
  page.on('download', (download) => downloads.push(download));
  await page.getByTestId('data-export').click();
  await expect(page.getByTestId('data-exported')).toBeVisible();
  await expect.poll(() => downloads.length).toBe(EXPORT_FILES);
  return Object.fromEntries(
    await Promise.all(
      downloads.map(
        async (download) =>
          [download.suggestedFilename(), await readFile((await download.path())!, 'utf8')] as const,
      ),
    ),
  );
}

test('Settings → Safety shows the full disclaimer, the warning signs and the emergency numbers', async ({
  page,
}, testInfo) => {
  test.setTimeout(JOURNEY_TIMEOUT_MS);
  await signUpToToday(page, testInfo.title);

  await page.goto('/settings');
  await page.getByTestId('settings-safety-link').click();

  await expect(page).toHaveURL(/\/settings\/safety$/);
  await expect(page.getByTestId('safety-disclaimer')).toContainText(
    "It is not a medical device and doesn't diagnose, treat or replace advice from a doctor, physiotherapist or dietitian. Stop and seek medical help if you feel unwell.",
  );
  await expect(page.getByTestId('reds-card')).toBeVisible();
  await expect(page.getByTestId('safety-emergency')).toContainText('call 112');
  await expect(page.getByTestId('safety-emergency')).toContainText('call 166 for an ambulance');
  await expectNoAccessibilityViolations(page);
});

test('one tap exports the JSON of everything and the Logs CSV', async ({ page }, testInfo) => {
  test.setTimeout(JOURNEY_TIMEOUT_MS);
  await signUpToToday(page, testInfo.title);
  await openYourData(page);
  await expectNoAccessibilityViolations(page);

  const files = await exportFiles(page);

  expect(Object.keys(files).sort()).toEqual([JSON_FILE_NAME, CSV_FILE_NAME].sort());
  const data = JSON.parse(files[JSON_FILE_NAME]!);
  expect(data.profile).toMatchObject({ country: 'GR' });
  expect(data.consents.map((consent: { purpose: string }) => consent.purpose).sort()).toEqual([
    'disclaimer',
    'health-data',
  ]);
  expect(data.screenings).toHaveLength(1);
  expect(files[CSV_FILE_NAME]!.startsWith(CSV_HEADER_START)).toBe(true);
});

test('deleting everything signs the person out, and signing in again finds no profile', async ({
  page,
}, testInfo) => {
  test.setTimeout(JOURNEY_TIMEOUT_MS);
  const email = uniqueEmail(testInfo.title);
  await signUpToToday(page, testInfo.title, email);
  await openYourData(page);

  // Asking first: keeping the data goes back.
  await page.getByTestId('data-delete').click();
  await expect(page.getByRole('heading', { name: 'Delete all your data?' })).toBeVisible();
  await expectNoAccessibilityViolations(page);
  await page.getByRole('button', { name: 'Keep my data' }).click();
  await expect(page.getByRole('heading', { name: 'Your data', level: 1 })).toBeVisible();

  await page.getByTestId('data-delete').click();
  await page.getByRole('button', { name: 'Yes, delete everything' }).click();

  // Signed out, at the start.
  await expect(page).toHaveURL(/\/start$/);
  await page.goto('/calendar');
  await expect(page).toHaveURL(/\/start$/);

  // The data is gone: a new invite and the same email start onboarding from the beginning.
  const [code] = await createInvites();
  await startAndSignIn(page, code!, email);
});

test('withdrawing health-data consent stops the app, keeps export and delete, and consent can be given again', async ({
  page,
}, testInfo) => {
  test.setTimeout(JOURNEY_TIMEOUT_MS);
  await signUpToToday(page, testInfo.title);
  await openYourData(page);

  // Asking first: keeping the consent goes back.
  await page.getByTestId('data-withdraw').click();
  await expect(
    page.getByRole('heading', { name: 'Withdraw your health data consent?' }),
  ).toBeVisible();
  await expectNoAccessibilityViolations(page);
  await page.getByRole('button', { name: 'Keep my consent' }).click();
  await expect(page.getByTestId('data-withdraw')).toBeVisible();

  await page.getByTestId('data-withdraw').click();
  await page.getByTestId('data-withdraw-confirm').click();

  // Switched off: export, then delete, and a way back; no more withdraw.
  await expect(page.getByTestId('data-withdrawn')).toContainText('Your consent was withdrawn');
  await expect(page.getByRole('heading', { name: 'Health data is switched off' })).toBeVisible();
  await expect(page.getByTestId('data-withdraw')).toHaveCount(0);
  await expect(page.getByTestId('data-delete')).toBeVisible();
  await expectNoAccessibilityViolations(page);

  // The export still works and the consent record shows when it was withdrawn.
  const files = await exportFiles(page);
  const consents = JSON.parse(files[JSON_FILE_NAME]!).consents as {
    purpose: string;
    withdrawnAt: string | null;
  }[];
  expect(consents.find((consent) => consent.purpose === 'health-data')?.withdrawnAt).toEqual(
    expect.any(String),
  );
  expect(consents.find((consent) => consent.purpose === 'disclaimer')?.withdrawnAt).toBeNull();

  // Health-data screens are closed; the data screen stays open.
  await page.goto('/calendar');
  await expect(page).toHaveURL(/\/consent$/);
  await page.goto('/settings/data');
  await expect(page.getByRole('heading', { name: 'Health data is switched off' })).toBeVisible();

  // Consent again: the app opens.
  await page.getByTestId('data-give-consent').click();
  await expect(page).toHaveURL(/\/consent$/);
  await page.getByRole('checkbox', { name: /I have read and accept/ }).check();
  await page.getByRole('checkbox', { name: /I agree that Stamina may process/ }).check();
  await page.getByRole('button', { name: 'Continue' }).click();
  await expect(page).toHaveURL(/\/calendar$/);
});
