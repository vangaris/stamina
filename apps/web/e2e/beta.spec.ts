import { expect, test } from '@playwright/test';
import { expectNoAccessibilityViolations } from './support/onboarding-flow.ts';
import { signUpToReveal } from './support/program-flow.ts';

// Needs the local stack: the seed script for invites, the fake auth server and the database.
test.skip(!!process.env.PLAYWRIGHT_BASE_URL, 'needs the local stack with the seed script');

const JOURNEY_TIMEOUT_MS = 120_000;
const INVITES_PER_ACTIVE_USER = 3;

test('feedback is one tap away on Today and Progress, and invites open up after the first Check-in', async ({
  page,
}, testInfo) => {
  test.setTimeout(JOURNEY_TIMEOUT_MS);
  await signUpToReveal(page, testInfo.title);
  await page.getByTestId('reveal-continue').click();
  await expect(page).toHaveURL(/\/calendar$/);

  // Feedback from Today.
  await page.getByTestId('feedback-open').click();
  await page.getByLabel('Your feedback').fill('The rest timer is great.');
  await expectNoAccessibilityViolations(page);
  await page.getByTestId('feedback-send').click();
  await expect(page.getByTestId('feedback-done')).toBeVisible();
  await page.getByTestId('feedback-close').click();
  await expect(page.getByTestId('feedback-sheet')).toBeHidden();

  // The same button on another main screen.
  await page.goto('/progress');
  await expect(page.getByTestId('feedback-open')).toBeVisible();

  // A person with nothing logged yet has no invites to give.
  await page.goto('/settings/invites');
  await expect(page.getByTestId('invites-not-yet')).toBeVisible();
  await expect(page.getByTestId('invite-row')).toHaveCount(0);

  // The first Check-in makes them active: three codes appear and stay the same on reload.
  await page.goto('/calendar');
  await page.getByTestId('checkin-score-4').click();
  await page.getByTestId('checkin-score-2').click();
  await page.getByTestId('checkin-score-3').click();
  await expect(page.getByTestId('checkin-done')).toBeVisible();

  await page.goto('/settings/invites');
  await expect(page.getByTestId('invite-row')).toHaveCount(INVITES_PER_ACTIVE_USER);
  const codes = await page.getByTestId('invite-code').allTextContents();
  await expectNoAccessibilityViolations(page);

  await page.reload();
  await expect(page.getByTestId('invite-row')).toHaveCount(INVITES_PER_ACTIVE_USER);
  expect(await page.getByTestId('invite-code').allTextContents()).toEqual(codes);
});
