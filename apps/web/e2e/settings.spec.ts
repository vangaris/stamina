import { expect, test } from '@playwright/test';
import { expectNoAccessibilityViolations } from './support/onboarding-flow.ts';
import { signUpToReveal } from './support/program-flow.ts';

// Needs the local stack: the seed script for invites, the fake auth server and the database.
test.skip(!!process.env.PLAYWRIGHT_BASE_URL, 'needs the local stack with the seed script');

const JOURNEY_TIMEOUT_MS = 120_000;
// The Home Screen guide is listed only on iOS, and these journeys run on an Android phone.
const ENTRIES = ['reminders', 'food', 'exercises', 'safety', 'data', 'how', 'invites'];

test('Settings groups its screens, every one is in view at phone size and one tap away', async ({
  page,
}, testInfo) => {
  test.setTimeout(JOURNEY_TIMEOUT_MS);
  await signUpToReveal(page, testInfo.title);
  await page.getByTestId('reveal-continue').click();
  await page.getByTestId('settings-link').click();
  await expect(page).toHaveURL(/\/settings$/);

  await expect(page.getByRole('heading', { level: 2 })).toHaveText([
    'Every day',
    'My preferences',
    'How I train',
    'My exercises',
    'Safety and privacy',
    'About Stamina',
    'Beta',
  ]);
  for (const entry of ENTRIES) {
    await expect(page.getByTestId(`settings-${entry}-link`)).toBeInViewport();
  }
  await expect(page.getByTestId('settings-install-link')).toHaveCount(0);
  await expectNoAccessibilityViolations(page);

  await page.getByTestId('settings-data-link').click();
  await expect(page).toHaveURL(/\/settings\/data$/);
});

test('Settings -> Exercises I avoid saves a pick and keeps it after a reload', async ({
  page,
}, testInfo) => {
  test.setTimeout(JOURNEY_TIMEOUT_MS);
  await signUpToReveal(page, testInfo.title);
  await page.getByTestId('reveal-continue').click();
  await page.getByTestId('settings-link').click();
  await page.getByTestId('settings-exercises-link').click();
  await expect(page).toHaveURL(/\/settings\/exercises$/);

  await expect(page.getByTestId('exercise-list')).toBeVisible();
  await expect(page.getByTestId('exercises-count')).toContainText('0 of 30 picked');
  await expectNoAccessibilityViolations(page);

  await page.getByTestId('exercise-search').fill('squat');
  const first = page.getByTestId('exercise-list').getByRole('checkbox').first();
  const name = await first.evaluate((box) => box.closest('label')?.textContent?.trim() ?? '');
  await first.click();
  await expect(page.getByTestId('exercises-count')).toContainText('1 of 30 picked');
  await page.getByTestId('exercises-save').click();
  await expect(page.getByTestId('exercises-saved')).toBeVisible();

  await page.reload();
  await expect(page.getByTestId('exercises-count')).toContainText('1 of 30 picked');
  await page.getByTestId('exercise-search').fill(name);
  await expect(page.getByTestId('exercise-list').getByRole('checkbox').first()).toBeChecked();
});

test('Settings -> Exercises I like saves a pick and keeps it after a reload', async ({
  page,
}, testInfo) => {
  test.setTimeout(JOURNEY_TIMEOUT_MS);
  await signUpToReveal(page, testInfo.title);
  await page.getByTestId('reveal-continue').click();
  await page.getByTestId('settings-link').click();
  await page.getByTestId('settings-likes-link').click();
  await expect(page).toHaveURL(/\/settings\/likes$/);

  await expect(page.getByTestId('exercise-list')).toBeVisible();
  await expect(page.getByTestId('exercises-count')).toContainText('0 of 30 picked');
  await expectNoAccessibilityViolations(page);

  await page.getByTestId('exercise-search').fill('squat');
  const first = page.getByTestId('exercise-list').getByRole('checkbox').first();
  const name = await first.evaluate((box) => box.closest('label')?.textContent?.trim() ?? '');
  await first.click();
  await page.getByTestId('exercises-save').click();
  await expect(page.getByTestId('exercises-saved')).toBeVisible();

  await page.reload();
  await expect(page.getByTestId('exercises-count')).toContainText('1 of 30 picked');
  await page.getByTestId('exercise-search').fill(name);
  await expect(page.getByTestId('exercise-list').getByRole('checkbox').first()).toBeChecked();
});

test('Settings -> How I train saves a style and keeps it after a reload', async ({
  page,
}, testInfo) => {
  test.setTimeout(JOURNEY_TIMEOUT_MS);
  await signUpToReveal(page, testInfo.title);
  await page.getByTestId('reveal-continue').click();
  await page.getByTestId('settings-link').click();
  await page.getByTestId('settings-style-link').click();
  await expect(page).toHaveURL(/\/settings\/style$/);
  await expectNoAccessibilityViolations(page);

  await page.getByLabel('Training style').selectOption('calisthenics');
  await page.getByTestId('style-save').click();
  await expect(page.getByTestId('style-saved')).toBeVisible();

  await page.reload();
  await expect(page.getByLabel('Training style')).toHaveValue('calisthenics');
});

test('Settings -> My equipment saves a list and keeps it after a reload', async ({
  page,
}, testInfo) => {
  test.setTimeout(JOURNEY_TIMEOUT_MS);
  await signUpToReveal(page, testInfo.title);
  await page.getByTestId('reveal-continue').click();
  await page.getByTestId('settings-link').click();
  await page.getByTestId('settings-equipment-link').click();
  await expect(page).toHaveURL(/\/settings\/equipment$/);
  await expectNoAccessibilityViolations(page);

  await page.getByRole('checkbox', { name: 'Barbell' }).click();
  await page.getByRole('checkbox', { name: 'Bench' }).click();
  await page.getByTestId('equipment-save').click();
  await expect(page.getByTestId('equipment-saved')).toBeVisible();

  await page.reload();
  await expect(page.getByRole('checkbox', { name: 'Barbell' })).toBeChecked();
  await expect(page.getByRole('checkbox', { name: 'Bench' })).toBeChecked();
  await expect(page.getByRole('checkbox', { name: 'Kettlebell' })).not.toBeChecked();
});

test('Exercises picked in onboarding are saved once the person has consented', async ({
  page,
}, testInfo) => {
  test.setTimeout(JOURNEY_TIMEOUT_MS);
  // Onboarding holds the pick on the device; the consent screen is where it is saved.
  await signUpToReveal(page, testInfo.title, { avoidFirstExercise: true });
  await page.getByTestId('reveal-continue').click();
  await page.getByTestId('settings-link').click();
  await page.getByTestId('settings-exercises-link').click();

  await expect(page.getByTestId('exercise-list')).toBeVisible();
  await expect(page.getByTestId('exercises-count')).toContainText('1 of 30 picked');
});

test('Settings -> How your Program is built explains it in plain words, in seven short sections', async ({
  page,
}, testInfo) => {
  test.setTimeout(JOURNEY_TIMEOUT_MS);
  await signUpToReveal(page, testInfo.title);
  await page.getByTestId('reveal-continue').click();
  await page.getByTestId('settings-link').click();
  await page.getByTestId('settings-how-link').click();
  await expect(page).toHaveURL(/\/settings\/how$/);

  await expect(
    page.getByRole('heading', { level: 1, name: 'How your Program is built' }),
  ).toBeVisible();
  await expect(page.getByRole('heading', { level: 2 })).toHaveText([
    'What it starts from',
    'Who decides what',
    'How it is organised',
    'How it adapts',
    'Meals',
    'Asking for advice',
    'Safety first',
  ]);
  await expect(page.getByTestId('how-decides')).toContainText('Fixed rules set every number');
  // The AI's part in meals is stated as it is: it suggests foods and portions inside the rules' limits.
  await expect(page.getByTestId('how-meals')).toContainText('only inside those limits');
  await expectNoAccessibilityViolations(page);
});
