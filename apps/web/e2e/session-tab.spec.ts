import { expect, test } from '@playwright/test';
import { expectNoAccessibilityViolations } from './support/onboarding-flow.ts';
import { signUpToReveal, TRAINING_SESSIONS } from './support/program-flow.ts';

// Needs the local stack: the seed script for invites and the fake auth server for sign-in.
test.skip(!!process.env.PLAYWRIGHT_BASE_URL, 'needs the local stack with the seed script');

test('the Session tab shows the week as slides, one tap or swipe from each Session', async ({
  page,
}, testInfo) => {
  await signUpToReveal(page, testInfo.title);
  await page.getByTestId('reveal-continue').click();
  await expect(page).toHaveURL(/\/today$/);

  await page
    .getByRole('tab', { name: 'Session' })
    .or(page.getByRole('link', { name: 'Session' }))
    .first()
    .click();
  await expect(page).toHaveURL(/\/session$/);
  await expect(page.getByRole('heading', { name: 'Your Sessions' })).toBeVisible();

  const region = page.getByRole('region', { name: 'Sessions this week' });
  await expect(region.locator('[aria-roledescription="slide"]')).toHaveCount(TRAINING_SESSIONS);
  await expect(region.getByTestId('session-slide-open').first()).toBeVisible();

  // Next moves one slide; the dot follows.
  await region.getByRole('button', { name: 'Next Session' }).click();
  await expect(region.locator('button[aria-current="true"]')).toHaveAttribute(
    'aria-label',
    `Session 2 of ${TRAINING_SESSIONS}`,
  );
  await expectNoAccessibilityViolations(page);

  // One tap opens the Session.
  await region.getByTestId('session-slide-open').nth(1).click();
  await expect(page).toHaveURL(/\/session\/[^/]+$/);
});
