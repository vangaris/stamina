import { expect, test, type Page } from '@playwright/test';
import { expectNoAccessibilityViolations } from './support/onboarding-flow.ts';
import { signUpToReveal } from './support/program-flow.ts';

// Needs the local stack: the seed script for invites, the fake auth server and the database.
test.skip(!!process.env.PLAYWRIGHT_BASE_URL, 'needs the local stack with the seed script');

const JOURNEY_TIMEOUT_MS = 120_000;

/** CI has no push service: the browser shows no notification support, so the reminder goes by email. */
async function withoutPush(page: Page) {
  await page.addInitScript(() => {
    Object.defineProperty(window, 'Notification', { value: undefined });
    Object.defineProperty(window, 'PushManager', { value: undefined });
  });
}

async function answerFirstCheckin(page: Page) {
  await page.getByTestId('checkin-score-4').click();
  await page.getByTestId('checkin-score-2').click();
  await page.getByTestId('checkin-score-3').click();
  await expect(page.getByTestId('checkin-done')).toBeVisible();
}

test('the reminder is set from Settings and the time survives a reload', async ({
  page,
}, testInfo) => {
  test.setTimeout(JOURNEY_TIMEOUT_MS);
  await withoutPush(page);
  await signUpToReveal(page, testInfo.title);
  await page.getByTestId('reveal-continue').click();
  await expect(page).toHaveURL(/\/calendar$/);

  await page.getByTestId('settings-link').click();
  await page.getByTestId('settings-reminders-link').click();
  await expect(page).toHaveURL(/\/settings\/reminders$/);
  await expect(page.getByRole('heading', { name: 'Reminders' })).toBeVisible();

  // The address defaults to the one the person signed in with; with no push on this browser the
  // notifications section says why instead of offering the button.
  await expect(page.getByLabel('Email for reminders')).toHaveValue(/@example\.com$/);
  await expect(page.getByTestId('notifications-status')).toContainText('cannot show notifications');
  await expect(page.getByTestId('notifications-turn-on')).toHaveCount(0);
  await expectNoAccessibilityViolations(page);

  const toggle = page.getByRole('checkbox', { name: 'Daily Check-in reminder' });
  await toggle.click();
  await page.getByLabel('Reminder time').selectOption('07:15');
  await page.getByTestId('reminders-save').click();
  await expect(page.getByTestId('reminders-message')).toHaveText('Saved.');

  await page.reload();
  await expect(page.getByLabel('Reminder time')).toHaveValue('07:15');
  await expect(toggle).toBeChecked();
  await expect(page.getByLabel('Email for reminders')).toHaveValue(/@example\.com$/);
});

test('the first Check-in asks about a daily reminder, and "Yes" sets it for 18:00', async ({
  page,
}, testInfo) => {
  test.setTimeout(JOURNEY_TIMEOUT_MS);
  await withoutPush(page);
  await signUpToReveal(page, testInfo.title);
  await page.getByTestId('reveal-continue').click();
  await expect(page).toHaveURL(/\/calendar$/);
  await expect(page.getByTestId('reminder-prompt')).toBeHidden();

  await answerFirstCheckin(page);
  const prompt = page.getByTestId('reminder-prompt');
  await expect(prompt.getByRole('heading', { name: 'Want a daily reminder?' })).toBeVisible();
  await expectNoAccessibilityViolations(page);

  await page.getByTestId('prompt-yes').click();
  await expect(page.getByTestId('prompt-done')).toContainText('Reminder set for 18:00');
  await expectNoAccessibilityViolations(page);

  await page.goto('/settings/reminders');
  await expect(page.getByLabel('Reminder time')).toHaveValue('18:00');
  await expect(page.getByRole('checkbox', { name: 'Daily Check-in reminder' })).toBeChecked();
});

test('"Not now" hides the question', async ({ page }, testInfo) => {
  test.setTimeout(JOURNEY_TIMEOUT_MS);
  await withoutPush(page);
  await signUpToReveal(page, testInfo.title);
  await page.getByTestId('reveal-continue').click();
  await expect(page).toHaveURL(/\/calendar$/);

  await answerFirstCheckin(page);
  await expect(page.getByTestId('reminder-prompt')).toBeVisible();
  await page.getByTestId('prompt-no').click();

  await expect(page.getByTestId('reminder-prompt')).toBeHidden();
  await page.reload();
  await expect(page.getByTestId('checkin-done')).toBeVisible();
  await expect(page.getByTestId('reminder-prompt')).toBeHidden();
});

test('a reload before answering keeps the question', async ({ page }, testInfo) => {
  test.setTimeout(JOURNEY_TIMEOUT_MS);
  await withoutPush(page);
  await signUpToReveal(page, testInfo.title);
  await page.getByTestId('reveal-continue').click();
  await expect(page).toHaveURL(/\/calendar$/);

  await answerFirstCheckin(page);
  await expect(page.getByTestId('reminder-prompt')).toBeVisible();
  await page.reload();

  await expect(page.getByTestId('checkin-done')).toBeVisible();
  await expect(page.getByTestId('reminder-prompt')).toBeVisible();
});
