import { expect, test } from '@playwright/test';
import { expectNoAccessibilityViolations } from './support/onboarding-flow.ts';
import { signUpToReveal } from './support/program-flow.ts';

// Needs the local stack: the seed script for invites, the fake auth server and the database.
test.skip(!!process.env.PLAYWRIGHT_BASE_URL, 'needs the local stack with the seed script');

const JOURNEY_TIMEOUT_MS = 120_000;
// The Home Screen guide is listed only on iOS, and these journeys run on an Android phone.
const ENTRIES = ['reminders', 'safety', 'data', 'invites'];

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
    'Safety and privacy',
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
