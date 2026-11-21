import { expect, test } from '@playwright/test';
import { expectNoAccessibilityViolations } from './support/onboarding-flow.ts';
import { signUpToReveal } from './support/program-flow.ts';

// Needs the local stack: the seed script for invites, the fake auth server and the database.
test.skip(!!process.env.PLAYWRIGHT_BASE_URL, 'needs the local stack with the seed script');

const JOURNEY_TIMEOUT_MS = 120_000;
const IPHONE_USER_AGENT =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1';

test.describe('an iPhone in a browser tab', () => {
  test.use({ userAgent: IPHONE_USER_AGENT });

  test('is shown how to add the app to the Home Screen after the reveal, and can skip it', async ({
    page,
  }, testInfo) => {
    test.setTimeout(JOURNEY_TIMEOUT_MS);
    await signUpToReveal(page, testInfo.title);

    await page.getByTestId('reveal-continue').click();

    await expect(page).toHaveURL(/\/install$/);
    await expect(
      page.getByRole('heading', { name: 'Add Stamina to your Home Screen' }),
    ).toBeVisible();
    await expect(page.getByTestId('install-step-share')).toContainText('Share');
    await expect(page.getByTestId('install-step-add')).toContainText('Add to Home Screen');
    await expectNoAccessibilityViolations(page);

    await page.getByTestId('install-skip').click();
    await expect(page).toHaveURL(/\/calendar$/);
  });

  test('"Done" goes on to Today too', async ({ page }, testInfo) => {
    test.setTimeout(JOURNEY_TIMEOUT_MS);
    await signUpToReveal(page, testInfo.title);
    await page.getByTestId('reveal-continue').click();
    await expect(page).toHaveURL(/\/install$/);

    await page.getByTestId('install-done').click();

    await expect(page).toHaveURL(/\/calendar$/);
  });
});

test('everyone else goes straight from the reveal to Today', async ({ page }, testInfo) => {
  test.setTimeout(JOURNEY_TIMEOUT_MS);
  await signUpToReveal(page, testInfo.title);

  await page.getByTestId('reveal-continue').click();

  await expect(page).toHaveURL(/\/calendar$/);
});
