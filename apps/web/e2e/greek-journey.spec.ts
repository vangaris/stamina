import { expect, test } from '@playwright/test';
import { ENGLISH_KEYS, checkGreekScreen, signUpToRevealInGreek } from './support/greek-flow.ts';
import { el, exact, expectNoEnglishIn } from './support/greek-text.ts';
import { expectNoAccessibilityViolations } from './support/onboarding-flow.ts';

// Needs the local stack: the seed script for invites, the fake auth server and the database.
test.skip(!!process.env.PLAYWRIGHT_BASE_URL, 'needs the local stack with the seed script');

// A phone set to Greek, signed up and driven in Greek from the invite screen on.
test.use({ locale: 'el-GR', viewport: { width: 375, height: 667 } });

const JOURNEY_TIMEOUT_MS = 180_000;
const INVITES_PER_ACTIVE_USER = 3;

test('a whole journey in Greek: sign-up, onboarding, reveal, Today, Check-in, Progress, Settings, Meals, feedback and invites', async ({
  page,
}, testInfo) => {
  test.setTimeout(JOURNEY_TIMEOUT_MS);
  await signUpToRevealInGreek(page, testInfo.title);

  // The Program reveal.
  await checkGreekScreen(page, 'program.reveal.title', ENGLISH_KEYS.reveal);
  await expect(page.getByRole('heading', exact('program.block.name.strength'))).toBeVisible();
  await page.getByTestId('reveal-continue').click();

  // Today, with the Check-in: three taps, in Greek.
  await expect(page).toHaveURL(/\/calendar$/);
  await checkGreekScreen(page, 'nav.calendar', ENGLISH_KEYS.today);
  const heading = page.getByTestId('checkin-heading');
  await expect(heading).toHaveText(el('checkin.sleep.question'));
  await page.getByTestId('checkin-score-4').click();
  await expect(heading).toHaveText(el('checkin.soreness.question'));
  await page.getByTestId('checkin-score-2').click();
  await expect(heading).toHaveText(el('checkin.energy.question'));
  await page.getByTestId('checkin-score-3').click();
  await expect(page.getByTestId('checkin-done')).toBeVisible();
  await expect(page.getByTestId('checkin-answers')).toContainText(
    el('checkin.done.score', { score: 4, max: 5 }),
  );
  await checkGreekScreen(page, 'nav.calendar', ENGLISH_KEYS.checkinDone);

  // The week view.
  await page.getByTestId('week-link').click();
  await checkGreekScreen(page, 'week.title', ['week.playDay', 'week.freeDay']);

  // Progress, from the tab bar.
  const nav = page.getByRole('navigation', exact('nav.label'));
  await nav.getByRole('link', exact('nav.progress')).click();
  await expect(page).toHaveURL(/\/progress$/);
  await expect(page.getByTestId('progress-verdict')).toBeVisible();
  await checkGreekScreen(page, 'nav.progress', ENGLISH_KEYS.progress);

  // Settings, from Today.
  // The tab bar link is covered by the Progress content here (reported as a finding), so go by URL.
  await page.goto('/calendar');
  await page.getByTestId('settings-link').click();
  await expect(page).toHaveURL(/\/settings$/);
  await checkGreekScreen(page, 'settings.title', ENGLISH_KEYS.settings);

  // The screens Settings opens.
  for (const [path, headingKey, introKey] of [
    ['/settings/reminders', 'reminders.title', 'reminders.intro'],
    ['/settings/safety', 'settings.safety.title', 'settings.safety.intro'],
    ['/settings/data', 'settings.data.title', 'settings.data.intro'],
    ['/settings/how', 'settings.how.title', 'settings.how.intro'],
  ] as const) {
    await page.goto(path);
    await checkGreekScreen(page, headingKey, [headingKey, introKey]);
  }

  // The Calendar: the week, month and day of the Program.
  await page.goto('/calendar');
  await checkGreekScreen(page, 'nav.calendar', []);

  // Meals: locked, so the unlock form (no extra setup).
  await nav.getByRole('link', exact('nav.meals')).click();
  await expect(page).toHaveURL(/\/meals$/);
  await expect(page.getByTestId('unlock-meals')).toBeVisible();
  await checkGreekScreen(page, 'meals.unlock.title', ENGLISH_KEYS.meals);

  // Feedback, from the button on Today.
  await page.goto('/calendar');
  await page.getByTestId('feedback-open').click();
  const sheet = page.getByTestId('feedback-sheet');
  await expect(
    page.getByRole('dialog').getByRole('heading', exact('feedback.title')),
  ).toBeVisible();
  await expectNoEnglishIn(sheet, ENGLISH_KEYS.feedback);
  await page
    .getByLabel(el('feedback.message.label'))
    .fill('Ο χρονομετρητής ανάπαυσης είναι τέλειος.');
  await expectNoAccessibilityViolations(page);
  await page.getByTestId('feedback-send').click();
  await expect(page.getByTestId('feedback-done')).toHaveText(el('feedback.sent'));
  await page.getByTestId('feedback-close').click();
  await expect(sheet).toBeHidden();

  // Invites: the Check-in above made this person active, so the codes are there.
  await page.goto('/settings/invites');
  await expect(page.getByTestId('invite-row')).toHaveCount(INVITES_PER_ACTIVE_USER);
  await checkGreekScreen(page, 'invites.title', ENGLISH_KEYS.invites);
});
