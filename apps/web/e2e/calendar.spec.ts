import { EVENT_PREP_REVIEWED } from '@stamina/domain';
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
  // The Calendar opens on the Day view of today; the Week view is one tab away.
  await expect(page.getByTestId('calendar-day')).toBeVisible();
  await page.getByRole('tab', { name: 'Week', exact: true }).click();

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
    await page.getByRole('tab', exact('calendar.view.week')).click();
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

test('adding an Event opens the Change flow, and the Event can be cancelled from its day', async ({
  page,
}, testInfo) => {
  test.setTimeout(JOURNEY_TIMEOUT_MS);
  // Trains any day and plays on varying days: the first Session is tomorrow, so a hard Event today
  // always falls inside its recovery window, whatever day the test runs on.
  await signUpToReveal(page, testInfo.title, { flexibleWeek: true });
  await page.getByTestId('reveal-continue').click();
  await page.goto('/calendar');

  await page.getByTestId('event-open').click();
  const sheet = page.getByTestId('event-sheet');
  await expect(sheet).toBeVisible();
  await expectNoAccessibilityViolations(page);
  await page.getByRole('radio', { name: 'Tournament' }).click();
  await page.getByTestId('event-save').click();

  // The Event raised a suggestion, so the Change flow opens for it.
  const flow = page.getByTestId('change-flow');
  await expect(flow).toBeVisible();
  await expect(flow).toContainText('How far should this change reach?');
  await page.getByTestId('change-flow-keep').click();
  await expect(flow).toBeHidden();

  // The Event is on today's cell and in the Day view, where it can be cancelled.
  await page.getByRole('tab', { name: 'Week', exact: true }).click();
  await expect(page.getByTestId('calendar-week')).toContainText('1 Activity');
  await page.getByRole('tab', { name: 'Day', exact: true }).click();
  await expect(page.getByTestId('event-row')).toHaveCount(1);
  await expect(page.getByTestId('event-row')).toContainText('Tournament');
  await expect(page.getByTestId('event-prepare')).toHaveCount(EVENT_PREP_REVIEWED ? 1 : 0);
  await page.getByTestId('event-cancel').click();
  await expect(page.getByTestId('event-row')).toHaveCount(0);
});

test('a tournament two weeks ahead can be prepared for: the draft is shown, accepted into the plan, and undone', async ({
  page,
}, testInfo) => {
  // Held back until a physio has reviewed it (ticket 53); the journey runs again with the flag on.
  test.skip(!EVENT_PREP_REVIEWED, 'tournament preparation is not reviewed yet');
  test.setTimeout(JOURNEY_TIMEOUT_MS);
  await signUpToReveal(page, testInfo.title, { flexibleWeek: true });
  await page.getByTestId('reveal-continue').click();
  await page.goto('/calendar');

  // The tournament is 14 days out: inside the stored weeks, far from any heavy Session's recovery window.
  const date = new Date(Date.now() + 14 * 24 * 60 * 60 * 1000);
  const day = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
  await page.getByTestId('event-open').click();
  await page.getByRole('radio', { name: 'Tournament' }).click();
  await page.getByTestId('event-date').fill(day);
  await page.getByTestId('event-save').click();
  await expect(page.getByTestId('event-sheet')).toBeHidden();

  // Two weeks on, open that day from the Week view, and prepare.
  await page.getByRole('tab', { name: 'Week', exact: true }).click();
  await page.getByTestId('calendar-next').click();
  await page.getByTestId('calendar-next').click();
  await page.getByTestId(`calendar-day-${day}`).click();
  await page.getByTestId('event-prepare').click();
  const sheet = page.getByTestId('event-prep');
  await expect(sheet).toBeVisible();
  await expect(page.getByTestId('event-prep-changes')).toBeVisible();
  await expect(page.getByTestId('event-prep-change').first()).toContainText('sets');
  await expectNoAccessibilityViolations(page);

  await page.getByTestId('event-prep-accept').click();
  await expect(page.getByTestId('event-prep-accepted')).toBeVisible();
  await page.getByTestId('event-prep-undo').click();
  await expect(page.getByTestId('event-prep-undone')).toBeVisible();
});
