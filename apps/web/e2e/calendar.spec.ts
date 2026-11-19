import { expect, test, type Page } from '@playwright/test';
import { checkGreekScreen, signUpToRevealInGreek } from './support/greek-flow.ts';
import { el, exact } from './support/greek-text.ts';
import { expectNoAccessibilityViolations } from './support/onboarding-flow.ts';
import { signUpToReveal } from './support/program-flow.ts';

// Needs the local stack: the seed script for invites, the fake auth server and the database.
test.skip(!!process.env.PLAYWRIGHT_BASE_URL, 'needs the local stack with the seed script');

const JOURNEY_TIMEOUT_MS = 180_000;
/** The stored weeks start tomorrow and run 28 days, so a Session shows within the next two months. */
const MONTHS_TO_LOOK = 2;
const SESSION_DAY = '[data-testid^="calendar-day-"]';
const SESSION_DOT = '[data-dot="session"]';

/** Opens the Month view and moves forward until a day with a Session mark shows; returns that day. */
async function findSessionDayInMonth(page: Page, monthTab: string, nextLabel: string) {
  await page.getByRole('tab', { name: monthTab, exact: true }).click();
  await expect(page.getByTestId('calendar-month')).toBeVisible();
  const day = page.locator(SESSION_DAY).filter({ has: page.locator(SESSION_DOT) });
  for (let look = 0; look < MONTHS_TO_LOOK && (await day.count()) === 0; look += 1) {
    await page.getByRole('button', { name: nextLabel, exact: true }).first().click();
    await expect(page.getByTestId('calendar-month')).toBeVisible();
  }
  await expect(day.first()).toBeVisible();
  return day.first();
}

test('the Calendar opens Week, Month and Day from the read model, and a Session opens from its day', async ({
  page,
}, testInfo) => {
  test.setTimeout(JOURNEY_TIMEOUT_MS);
  await signUpToReveal(page, testInfo.title);
  await page.getByTestId('reveal-continue').click();

  await page.goto('/calendar');
  await expect(page.getByRole('heading', { level: 1, name: 'Calendar' })).toBeVisible();

  // Week: seven days, today marked.
  await expect(page.getByTestId('calendar-week')).toBeVisible();
  await expect(page.getByTestId('calendar-week').locator(SESSION_DAY)).toHaveCount(7);
  await expect(page.locator('[aria-current="date"]').first()).toBeVisible();
  await expectNoAccessibilityViolations(page);

  // Month: whole weeks, marks only, each day named in words.
  const sessionDay = await findSessionDayInMonth(page, 'Month', 'Next');
  await expect(sessionDay).toHaveAttribute('aria-label', /Session/);
  await expectNoAccessibilityViolations(page);

  // Day: opened from a day of the Month, with its Session.
  await sessionDay.click();
  await expect(page.getByTestId('calendar-day')).toBeVisible();
  await expect(page.getByTestId('calendar-day-session')).toBeVisible();
  await expectNoAccessibilityViolations(page);

  await page.getByRole('button', { name: 'Open Session', exact: true }).click();
  await expect(page).toHaveURL(/\/session\/[0-9a-f-]{36}$/);
});

test.describe('in Greek', () => {
  test.use({ locale: 'el-GR', viewport: { width: 375, height: 667 } });

  test('the Calendar opens Week, Month and Day in Greek', async ({ page }, testInfo) => {
    test.setTimeout(JOURNEY_TIMEOUT_MS);
    await signUpToRevealInGreek(page, testInfo.title);
    await page.getByTestId('reveal-continue').click();

    await page.goto('/calendar');
    await checkGreekScreen(page, 'nav.calendar', ['calendar.today', 'calendar.view.month']);
    await expect(page.getByTestId('calendar-week')).toBeVisible();

    const sessionDay = await findSessionDayInMonth(
      page,
      el('calendar.view.month'),
      el('calendar.next'),
    );
    await expect(sessionDay).toHaveAttribute('aria-label', new RegExp(el('calendar.dot.session')));
    await checkGreekScreen(page, 'nav.calendar', []);

    await sessionDay.click();
    await expect(page.getByTestId('calendar-day-session')).toBeVisible();
    await expect(page.getByRole('button', exact('calendar.session.open'))).toBeVisible();
    await checkGreekScreen(page, 'nav.calendar', []);
  });
});
