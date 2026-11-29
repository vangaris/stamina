import { expect, type Page } from '@playwright/test';
import { createInvites } from './create-invites.ts';
import { expectGreekScreen, el, exact } from './greek-text.ts';
import {
  ADULT_BIRTH_YEAR,
  expectNoAccessibilityViolations,
  OTP,
  uniqueEmail,
} from './onboarding-flow.ts';
import { expectNoTruncation } from './truncation.ts';

/** English key phrases per screen: the check in `expectGreekScreen` fails if any of them shows. */
export const ENGLISH_KEYS = {
  start: ['start.title', 'start.description', 'start.label', 'start.hint'],
  signInEmail: ['signIn.email.title', 'signIn.email.hint', 'signIn.email.submit'],
  signInCode: ['signIn.code.title', 'signIn.code.resend'],
  about: [
    'onboarding.about.title',
    'onboarding.about.needs.label',
    'onboarding.about.needs.options.training',
    'onboarding.about.birthYear.hint',
    'onboarding.about.country.placeholder',
  ],
  sport: ['onboarding.sport.title', 'onboarding.sport.sport.label'],
  play: [
    'onboarding.play.title',
    'onboarding.sport.playDays.label',
    'onboarding.sport.playMinutes.label',
    'onboarding.sport.intensity.label',
  ],
  goal: ['onboarding.goal.title', 'onboarding.goal.label', 'onboarding.goal.options.strength'],
  week: [
    'onboarding.week.title',
    'onboarding.week.sessionsPerWeek.label',
    'onboarding.week.sessionMinutes.label',
    'onboarding.week.availableDays.label',
  ],
  style: ['onboarding.style.title', 'onboarding.style.intro', 'onboarding.style.skip'],
  avoid: ['onboarding.avoid.title', 'onboarding.avoid.intro', 'onboarding.avoid.skip'],
  consent: [
    'consent.title',
    'consent.disclaimer.text',
    'consent.healthData.title',
    'consent.healthData.intro',
    'consent.healthData.where',
  ],
  screening: ['screening.title', 'screening.intro', 'screening.unsure'],
  outcome: ['screening.outcome.title'],
  reveal: [
    'program.reveal.title',
    'program.reveal.continue',
    'program.block.name.strength',
    'program.block.equipment',
  ],
  today: ['checkin.sleep.question', 'checkin.progress.label'],
  checkinDone: ['checkin.done.title', 'checkin.unusual.title', 'checkin.unusual.none'],
  progress: [
    'progress.verdict.title',
    'progress.weighIn.title',
    'progress.weighIn.optional',
    'progress.load.title',
  ],
  settings: ['settings.title', 'settings.safety.link', 'settings.data.link'],
  feedback: ['feedback.title', 'feedback.intro', 'feedback.message.label', 'feedback.send'],
  invites: ['invites.title', 'invites.intro', 'invites.codes.label'],
  meals: [
    'meals.unlock.title',
    'meals.unlock.intro',
    'meals.unlock.sex.label',
    'meals.unlock.everyday.label',
    'meals.unlock.allergens.label',
  ],
} as const;

/** Waits for a screen's Greek heading, runs the English-leak, truncation and accessibility checks. */
export async function checkGreekScreen(
  page: Page,
  headingKey: string,
  englishKeys: readonly string[],
) {
  await expectGreekScreen(page, { headingKey, englishKeys });
  await expectNoTruncation(page);
  await expectNoAccessibilityViolations(page);
}

/** Invite code, then sign in with the emailed code, all in Greek: lands on the first onboarding screen. */
export async function startAndSignInInGreek(page: Page, code: string, email: string) {
  await page.goto('/start');
  await checkGreekScreen(page, 'start.title', ENGLISH_KEYS.start);
  await page.getByLabel(el('start.label')).fill(code);
  await page.getByRole('button', exact('start.submit')).click();
  await expect(page).toHaveURL(/\/sign-in$/);

  await checkGreekScreen(page, 'signIn.email.title', ENGLISH_KEYS.signInEmail);
  await page.getByRole('textbox', exact('signIn.email.label')).fill(email);
  await page.getByRole('button', exact('signIn.email.submit')).click();
  await checkGreekScreen(page, 'signIn.code.title', ENGLISH_KEYS.signInCode);
  await page.getByLabel(el('signIn.code.label', { length: 6 })).fill(OTP);
  await page.getByRole('button', exact('signIn.code.submit')).click();
  await expect(page.getByRole('heading', exact('onboarding.about.title'))).toBeVisible();
}

export async function answerAboutInGreek(
  page: Page,
  { needsKey, country }: { needsKey: string; country: string },
) {
  await checkGreekScreen(page, 'onboarding.about.title', ENGLISH_KEYS.about);
  await page.getByRole('radio', exact(needsKey)).click();
  await page.getByLabel(el('onboarding.about.birthYear.label')).fill(ADULT_BIRTH_YEAR);
  await page.getByLabel(el('onboarding.about.country.label')).selectOption(country);
  await page.getByRole('button', exact('onboarding.actions.next')).click();
}

/** Kitesurfing, hard, on Saturdays. */
export async function answerSportInGreek(page: Page) {
  await checkGreekScreen(page, 'onboarding.sport.title', ENGLISH_KEYS.sport);
  await page.getByRole('radio', exact('onboarding.sport.sport.options.kitesurfing')).click();
  await page.getByRole('button', exact('onboarding.actions.next')).click();
  await checkGreekScreen(page, 'onboarding.play.title', ENGLISH_KEYS.play);
  await page.getByRole('checkbox', exact('onboarding.weekdays.sat')).click();
  await page.getByRole('radio', exact('onboarding.sport.intensity.options.hard')).click();
  await page.getByRole('button', exact('onboarding.actions.next')).click();
}

export async function answerGoalInGreek(page: Page, goalKey: string, buttonKey: string) {
  await checkGreekScreen(page, 'onboarding.goal.title', ENGLISH_KEYS.goal);
  await page.getByRole('radio', exact(goalKey)).click();
  await page.getByRole('button', exact(buttonKey)).click();
}

/** The training-week step: a 45-minute Session on Monday and Thursday, two a week. */
export async function answerWeekInGreek(page: Page) {
  await expect(page.getByText(el('onboarding.progress.step', { step: 5, total: 7 }))).toBeVisible();
  await checkGreekScreen(page, 'onboarding.week.title', ENGLISH_KEYS.week);
  await page
    .getByRole('radio', {
      name: el('onboarding.week.sessionMinutes.option', { minutes: 45 }),
      exact: true,
    })
    .click();
  for (const day of ['mon', 'thu']) {
    await page.getByRole('checkbox', exact(`onboarding.weekdays.${day}`)).click();
  }
  await page
    .getByRole('spinbutton', exact('onboarding.week.sessionsPerWeek.label'))
    .press('ArrowDown');
  await page.getByRole('button', exact('onboarding.actions.next')).click();

  // The training style: optional, so Continue with nothing picked.
  await expect(page.getByText(el('onboarding.progress.step', { step: 6, total: 7 }))).toBeVisible();
  await checkGreekScreen(page, 'onboarding.style.title', ENGLISH_KEYS.style);
  await page.getByRole('button', exact('onboarding.actions.next')).click();

  // The exercises to skip: optional, so Finish with nothing picked.
  await expect(page.getByText(el('onboarding.progress.step', { step: 7, total: 7 }))).toBeVisible();
  await checkGreekScreen(page, 'onboarding.avoid.title', ENGLISH_KEYS.avoid);
  await page.getByRole('button', exact('onboarding.actions.finish')).click();
}

/** Both consents, then the all-no Screening and its outcome screen, in Greek. */
export async function consentAndScreenInGreek(page: Page) {
  await expect(page).toHaveURL(/\/consent$/);
  await checkGreekScreen(page, 'consent.title', ENGLISH_KEYS.consent);
  await page.getByRole('checkbox', exact('consent.disclaimer.accept')).check();
  await page.getByRole('checkbox', { name: el('consent.healthData.accept') }).check();
  await page.getByRole('button', exact('consent.actions.continue')).click();
  await expect(page).toHaveURL(/\/screening$/);

  await checkGreekScreen(page, 'screening.title', ENGLISH_KEYS.screening);
  for (const group of await page.getByRole('radiogroup').all()) {
    await group.getByRole('radio', exact('screening.no')).click();
  }
  await page.getByRole('button', exact('screening.actions.submit')).click();
  await checkGreekScreen(page, 'screening.outcome.title', ENGLISH_KEYS.outcome);
  await page.getByRole('button', exact('screening.outcome.continue')).click();
}

/** A new person who wants a training program, signed up and cleared in Greek: ends on the Program reveal. */
export async function signUpToRevealInGreek(page: Page, testTitle: string) {
  const [code] = await createInvites();
  await startAndSignInInGreek(page, code!, uniqueEmail(testTitle));
  await answerAboutInGreek(page, {
    needsKey: 'onboarding.about.needs.options.training',
    country: 'GR',
  });
  await answerSportInGreek(page);
  await answerGoalInGreek(page, 'onboarding.goal.options.strength', 'onboarding.actions.next');
  await answerWeekInGreek(page);
  await consentAndScreenInGreek(page);
  await expect(page).toHaveURL(/\/reveal$/);
}
