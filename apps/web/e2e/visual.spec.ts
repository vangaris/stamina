import { expect, test, type Page } from '@playwright/test';
import { signUpToReveal } from './support/program-flow.ts';

// Needs the local stack: the seed script for invites, the fake auth server and the database.
test.skip(!!process.env.PLAYWRIGHT_BASE_URL, 'needs the local stack with the seed script');

// Phone width, the size the design is reviewed at.
test.use({ viewport: { width: 375, height: 667 } });

const JOURNEY_TIMEOUT_MS = 180_000;
const MAX_DIFF_PIXEL_RATIO = 0.01;

const TABS = [
  { name: 'today', path: '/today' },
  { name: 'calendar', path: '/calendar' },
  { name: 'meals', path: '/meals' },
  { name: 'progress', path: '/progress' },
] as const;
const SCHEMES = ['light', 'dark'] as const;

/** "Thursday, November 19": a Session's day, as the Today card, the slides and the week show it. */
const LONG_DATE = /^[A-Za-z]+day, [A-Za-z]+ \d{1,2}$/;
/** "Nov 10": a week or a weigh-in on Progress. */
const SHORT_DATE = /^([A-Za-z]{3} \d{1,2}|\d{1,2} [A-Za-z]{3})$/;

/** What changes from day to day or run to run: dates, clock times, the server state line. */
const changing = (page: Page) => [
  page.getByTestId('today-date'),
  page.getByTestId('api-status'),
  page.locator('time'),
  page.getByText(LONG_DATE),
  page.getByText(SHORT_DATE),
];

/**
 * A layout guard: the four tabs at phone width in light and dark, compared with the stored
 * screenshots, so a layout change is seen before it merges. Baselines are per platform: `*-darwin.png`
 * from Chromium on macOS (refresh with `pnpm --filter @stamina/web exec playwright test
 * e2e/visual.spec.ts --project=phone --update-snapshots`), and `*-linux.png` from the CI job
 * "Journeys in Chromium" (the Linux fonts differ, so they are never made on a Mac). After a
 * deliberate layout change CI fails the Linux comparison: download the `playwright-report-journeys`
 * artifact of that run, copy the `*-actual.png` files under its `test-results` folder over the Linux baselines as
 * `<name>-phone-linux.png`, and review the images in the diff.
 */
test('the four tabs keep their layout at phone width, in light and dark', async ({
  page,
}, testInfo) => {
  test.setTimeout(JOURNEY_TIMEOUT_MS);
  await signUpToReveal(page, testInfo.title);
  await page.getByTestId('reveal-continue').click();
  await expect(page).toHaveURL(/\/today$/);

  for (const scheme of SCHEMES) {
    await page.emulateMedia({ colorScheme: scheme, reducedMotion: 'reduce' });
    for (const { name, path } of TABS) {
      await page.goto(path);
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
      await page.waitForLoadState('networkidle');
      await expect(page).toHaveScreenshot(`${name}-${scheme}.png`, {
        mask: changing(page),
        animations: 'disabled',
        maxDiffPixelRatio: MAX_DIFF_PIXEL_RATIO,
      });
    }
  }
});
