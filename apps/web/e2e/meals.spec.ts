import { expect, test, type Page } from '@playwright/test';
import { expectNoAccessibilityViolations } from './support/onboarding-flow.ts';
import {
  acceptConsents,
  answerScreening,
  continueFromOutcome,
  QUESTION,
  signUpToConsent,
  signUpToToday,
} from './support/screening-flow.ts';

// Needs the local stack: the seed script for invites, the fake auth server and the database.
test.skip(!!process.env.PLAYWRIGHT_BASE_URL, 'needs the local stack with the seed script');

const JOURNEY_TIMEOUT_MS = 120_000;
/** The default meals per day is three: breakfast, lunch and dinner. */
const DEFAULT_MEAL_SLOTS = 3;

/**
 * The meal slide in view. The day opens on the next meal, so this is the "next" meal: the
 * carousel's current dot ("Meal 2 of 3") says which slide it is.
 */
async function currentMealSlide(page: Page) {
  const dot = page.getByTestId('meal-day').locator('button[aria-current="true"]');
  const label = (await dot.getAttribute('aria-label')) ?? '';
  const position = Number(/(\d+) of/.exec(label)?.[1]);
  return page.getByTestId(`meal-day-${position - 1}`);
}

async function openMeals(page: Page) {
  await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Meals' }).click();
  await expect(page).toHaveURL(/\/meals$/);
  await expect(page.getByRole('heading', { name: 'Meals', level: 1 })).toBeVisible();
}

test('unlock Meals, see the targets, log water, and Today shows the meal slots and the water bar', async ({
  page,
}, testInfo) => {
  test.setTimeout(JOURNEY_TIMEOUT_MS);
  await signUpToToday(page, testInfo.title);

  // Locked: Today offers to unlock Meals and shows no meal slots or water.
  await expect(page.getByTestId('unlock-meals-card')).toBeVisible();
  await expect(page.getByTestId('water-bar')).toHaveCount(0);
  await page.getByTestId('unlock-meals-link').click();
  await expect(page).toHaveURL(/\/meals$/);
  const form = page.getByTestId('unlock-meals');
  await expect(form).toBeVisible();
  await expect(form.getByRole('checkbox')).toHaveCount(14);
  await expect(page.getByTestId('unlock-direction')).toHaveCount(0);
  await expectNoAccessibilityViolations(page);

  // Missing answers are named and nothing is saved.
  await page.getByTestId('unlock-save').click();
  await expect(page.getByText('Enter a height between 120 and 230 cm.')).toBeVisible();
  await expect(page.getByTestId('targets')).toHaveCount(0);

  await page.getByRole('radio', { name: 'Female', exact: true }).click();
  await page.getByLabel('Height').fill('168');
  await page.getByLabel('Weight').fill('62');
  await page.getByRole('radio', { name: 'On my feet', exact: true }).click();
  await form.getByRole('checkbox', { name: 'Peanuts', exact: true }).click();
  await page.getByTestId('unlock-dislike').fill('olives');
  await page.getByTestId('unlock-dislike-add').click();
  await expect(page.getByTestId('unlock-dislikes')).toContainText('olives');
  await page.getByTestId('unlock-save').click();

  // Ready: the day's targets and the water target.
  await expect(page.getByTestId('targets')).toBeVisible();
  await expect(page.getByTestId('day-type')).not.toBeEmpty();
  await expect(page.getByTestId('targets-energy')).toContainText('kcal');
  await expect(page.getByTestId('targets-protein')).toContainText('Protein');
  await expect(page.getByTestId('targets-carbs')).toContainText('Carbohydrate');
  await expect(page.getByTestId('targets-fat')).toContainText('Fat');
  await expect(page.getByTestId('reds-card')).toBeVisible();
  await expect(page.getByTestId('meals-guidance')).toContainText('ask a dietitian');
  await expect(page.getByTestId('meals-water-progress')).toContainText('0 of');

  // One slider of the day's meals opens on the next meal: a dish with its portions and macros,
  // and three one-tap answers.
  const nextMeal = await currentMealSlide(page);
  await expect(nextMeal).toBeVisible();
  await expect(nextMeal.getByTestId('meal-day-title')).not.toBeEmpty();
  await expect(
    nextMeal.getByTestId('meal-day-portions').getByRole('listitem').first(),
  ).toContainText(/\d+ g|\(\d+ g\)/);
  await expect(nextMeal.getByTestId('meal-day-macros')).toContainText('kcal');
  await expect(nextMeal.getByRole('button', { name: /^Ate it: / })).toBeVisible();
  await expect(nextMeal.getByRole('button', { name: /^Something else: / })).toBeVisible();
  await expect(nextMeal.getByRole('button', { name: /^Skipped: / })).toBeVisible();
  await expect(page.getByTestId('next-meal')).toHaveCount(0);
  await expect(page.getByTestId('meal-day').locator('[aria-roledescription="slide"]')).toHaveCount(
    DEFAULT_MEAL_SLOTS,
  );
  await expectNoAccessibilityViolations(page);

  // Phase A has no AI provider: no idea is labelled as AI. Another idea swaps the dish for a
  // different template and Today shows the new title.
  await expect(page.getByTestId('meal-day-ai-label')).toHaveCount(0);
  const first = (await nextMeal.getByTestId('meal-day-title').innerText()).trim();
  await nextMeal.getByRole('button', { name: `Another idea for ${first}` }).click();
  await expect(nextMeal.getByTestId('meal-day-title')).not.toHaveText(first);
  await expect(page.getByTestId('another-idea-error')).toHaveCount(0);
  await expect(page.getByTestId('meal-day-ai-label')).toHaveCount(0);
  const swapped = (await nextMeal.getByTestId('meal-day-title').innerText()).trim();
  await expect(page.getByTestId('meal-day-announcement')).toContainText(swapped);
  await expect(page.getByTestId('meal-day-title').filter({ hasText: swapped })).toHaveCount(1);
  await expect(page.getByTestId('meal-day').locator('[aria-roledescription="slide"]')).toHaveCount(
    DEFAULT_MEAL_SLOTS,
  );
  await expectNoAccessibilityViolations(page);
  await page
    .getByRole('navigation', { name: 'Main' })
    .getByRole('link', { name: 'Calendar' })
    .click();
  await expect(page).toHaveURL(/\/calendar$/);
  await expect(page.locator('[data-kind="meal-slot"]').filter({ hasText: swapped })).toHaveCount(1);
  await openMeals(page);
  await expect((await currentMealSlide(page)).getByTestId('meal-day-title')).toHaveText(swapped);

  // One tap on Ate it: the slide marks it and stays where it is (the position is kept).
  const dish = swapped;
  await nextMeal.getByRole('button', { name: `Ate it: ${dish}` }).click();
  const logged = page.getByTestId('meal-day').locator('[data-status="ate"]');
  await expect(logged).toHaveCount(1);
  await expect(logged.getByTestId('meal-day-title')).toHaveText(dish);
  // A screen reader hears what was logged (the sighted see the slide change).
  await expect(page.getByTestId('meal-day-announcement')).toContainText(`Logged: Ate it, ${dish}.`);
  await expect(logged.getByRole('button', { name: `Ate it: ${dish}` })).toHaveAttribute(
    'aria-pressed',
    'true',
  );

  // The slide changes a status with one tap on a different button.
  await logged.getByRole('button', { name: `Skipped: ${dish}` }).click();
  await expect(page.getByTestId('meal-day').locator('[data-status="skipped"]')).toHaveCount(1);
  await expect(page.getByTestId('meal-day').locator('[data-status="ate"]')).toHaveCount(0);
  await page
    .getByTestId('meal-day')
    .getByRole('button', { name: `Ate it: ${dish}` })
    .click();
  await expect(page.getByTestId('meal-day').locator('[data-status="ate"]')).toHaveCount(1);
  await expectNoAccessibilityViolations(page);

  // One tap adds 250 ml.
  await page.getByRole('button', { name: 'Add 250 ml of water' }).click();
  await expect(page.getByTestId('meals-water-progress')).toContainText('250 of');

  // Today: the meal slots and the water bar with what was drunk.
  await page
    .getByRole('navigation', { name: 'Main' })
    .getByRole('link', { name: 'Calendar' })
    .click();
  await expect(page).toHaveURL(/\/calendar$/);
  await expect(page.getByTestId('unlock-meals-card')).toHaveCount(0);
  await expect(page.locator('[data-kind="meal-slot"]')).toHaveCount(DEFAULT_MEAL_SLOTS);
  // The water bar and the Check-in are both in view without scrolling on a small phone.
  await page.setViewportSize({ width: 375, height: 667 });
  await expect(page.getByTestId('water-bar')).toBeInViewport({ ratio: 1 });
  await expect(page.getByTestId('checkin-score-5')).toBeInViewport({ ratio: 1 });
  await expect(page.getByTestId('meal-title').first()).not.toBeEmpty();
  await expect(page.locator('[data-kind="meal-slot"]').filter({ hasText: dish })).toContainText(
    'Ate it',
  );
  await expect(page.getByTestId('today-water')).toContainText('250 of');

  // The same buttons are on Today.
  await page.getByTestId('today-water-add-500').click();
  await expect(page.getByTestId('today-water')).toContainText('750 of');
});

test('Settings -> Safety shows the warning-signs card', async ({ page }, testInfo) => {
  test.setTimeout(JOURNEY_TIMEOUT_MS);
  await signUpToToday(page, testInfo.title);

  await page.getByTestId('settings-link').click();
  await expect(page).toHaveURL(/\/settings$/);
  await page.getByTestId('settings-safety-link').click();
  await expect(page).toHaveURL(/\/settings\/safety$/);

  const card = page.getByTestId('reds-card');
  await expect(card).toBeVisible();
  await expect(card).toContainText('talk to a doctor or dietitian');
  await expectNoAccessibilityViolations(page);
});

test('Settings -> Foods I avoid is locked before Meals, then edits the list and keeps it', async ({
  page,
}, testInfo) => {
  test.setTimeout(JOURNEY_TIMEOUT_MS);
  await signUpToToday(page, testInfo.title);

  await page.getByTestId('settings-link').click();
  await page.getByTestId('settings-food-link').click();
  await expect(page).toHaveURL(/\/settings\/food$/);
  await expect(page.getByTestId('food-locked')).toContainText('Set up Meals first');

  await openMeals(page);
  await page.getByRole('radio', { name: 'Female', exact: true }).click();
  await page.getByLabel('Height').fill('168');
  await page.getByLabel('Weight').fill('62');
  await page.getByRole('radio', { name: 'On my feet', exact: true }).click();
  await page.getByTestId('unlock-dislike').fill('olives');
  await page.getByTestId('unlock-dislike-add').click();
  await page.getByTestId('unlock-save').click();
  await expect(page.getByTestId('targets')).toBeVisible();

  await page.goto('/settings/food');
  await expect(page.getByTestId('unlock-dislikes')).toContainText('olives');
  await expectNoAccessibilityViolations(page);
  await page.getByTestId('unlock-dislike').fill('okra');
  await page.getByTestId('unlock-dislike-add').click();
  await page.getByRole('button', { name: 'Remove olives' }).click();
  await page.getByTestId('food-save').click();
  await expect(page.getByTestId('food-saved')).toBeVisible();

  await page.reload();
  const list = page.getByTestId('unlock-dislikes');
  await expect(list).toContainText('okra');
  await expect(list).not.toContainText('olives');
});

test('Advice: ask about the plan and about a meal, and be told plainly when there is no answer', async ({
  page,
}, testInfo) => {
  test.setTimeout(JOURNEY_TIMEOUT_MS);
  await signUpToToday(page, testInfo.title);
  await openMeals(page);
  await page.getByRole('radio', { name: 'Female', exact: true }).click();
  await page.getByLabel('Height').fill('168');
  await page.getByLabel('Weight').fill('62');
  await page.getByRole('radio', { name: 'On my feet', exact: true }).click();
  await page.getByTestId('unlock-save').click();
  await expect(page.getByTestId('targets')).toBeVisible();

  // The whole plan, from the page header.
  await page.getByRole('button', { name: /Ask for advice about This week/ }).click();
  const sheet = page.getByRole('dialog', { name: 'Ask for advice' });
  await expect(sheet).toBeVisible();
  await expect(sheet.getByTestId('advice-topic')).toContainText("This week's meals and training");
  await expect(sheet.getByTestId('advice-questions').getByRole('button')).toHaveCount(1);
  await expectNoAccessibilityViolations(page);
  await sheet.getByTestId('advice-question-why-plan').click();
  // No AI is switched on in this stack (Phase A): the answer says so, and the plan is untouched.
  await expect(sheet.getByTestId('advice-unavailable')).toContainText('not available right now');
  await sheet.getByTestId('advice-ask-another').click();
  await expect(sheet.getByTestId('advice-questions')).toBeVisible();
  await sheet.getByRole('button', { name: 'Close' }).click();
  await expect(sheet).toBeHidden();

  // One meal, from its slide: the selection names the meal.
  const slide = page.getByTestId('meal-day-0');
  const title = (await slide.getByTestId('meal-day-title').textContent())?.trim() ?? '';
  await slide.getByTestId('advice-button').click();
  await expect(
    page.getByRole('dialog', { name: 'Ask for advice' }).getByTestId('advice-topic'),
  ).toContainText(title);
  await expect(
    page
      .getByRole('dialog', { name: 'Ask for advice' })
      .getByTestId('advice-questions')
      .getByRole('button'),
  ).toHaveCount(2);
});

test('a person with Nutrition switched off sees the notice, no targets and no water', async ({
  page,
}, testInfo) => {
  test.setTimeout(JOURNEY_TIMEOUT_MS);
  await signUpToConsent(page, testInfo.title);
  await acceptConsents(page);
  await answerScreening(page, { yes: [QUESTION.eatingDisorder] });
  await page.getByRole('button', { name: 'Continue' }).click();
  await continueFromOutcome(page);
  await expect(page).toHaveURL(/\/calendar$/);

  await expect(page.getByTestId('unlock-meals-card')).toHaveCount(0);
  await expect(page.getByTestId('water-bar')).toHaveCount(0);
  await openMeals(page);
  await expect(page.getByTestId('meals-off')).toContainText('Nutrition is switched off for you');
  await expect(page.getByTestId('targets')).toHaveCount(0);
  await expect(page.getByTestId('unlock-meals')).toHaveCount(0);
});
