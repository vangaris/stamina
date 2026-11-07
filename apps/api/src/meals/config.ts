/**
 * Names the prompt and schema meal ideas were made with (stored as the day's `prompt_version`).
 * Change it with every change to `build-meal-ideas-prompt.ts` or `meal-ideas-answer-schema.ts`:
 * the evaluation set runs in CI when they change, and a stored day says which version made it.
 */
export const MEAL_IDEAS_PROMPT_VERSION = 'meal-ideas-v2';

/** One call plus up to two regenerations when the answer fails the validators (spec "AI layer", Fallbacks). */
export const MEAL_IDEAS_MAX_ATTEMPTS = 3;

/**
 * The most time one request spends waiting for the model, in milliseconds. Once it is used up
 * the slots not yet filled keep their template, so a slow provider cannot hold the request for
 * attempts x the provider's own timeout.
 */
export const MEAL_IDEAS_TIME_BUDGET_MS = 45_000;

/**
 * How long a claim on a day's generation holds before another request may take it over: the
 * time budget, the provider's own timeout (an attempt may start just inside the budget) and a
 * margin. A request that dies mid-call blocks the day's AI for no longer than this.
 */
export const MEAL_IDEAS_CLAIM_TTL_MS = MEAL_IDEAS_TIME_BUDGET_MS + 20_000 + 10_000;

/**
 * Only a date this many days before or after today (UTC) may make AI ideas or store a day, so a
 * request cannot write rows for any date it names. Other dates get the rules' templates.
 */
export const MEAL_IDEAS_DATE_WINDOW_DAYS = 1;

/** The first this many 'another idea' taps of a day ask the AI; later ones rotate the templates. */
export const MEAL_IDEAS_ANOTHER_PER_DAY = 3;

/**
 * The most portions one meal may carry before the schema itself refuses the answer (the rules'
 * limits, with a problem code, are checked by `validateMealIdea`).
 */
export const MEAL_IDEAS_ANSWER_MAX_PORTIONS = 20;

/** The largest protein estimate the schema accepts, in grams, and the largest `unitIndex` (an ingredient has one to three household units). */
export const MEAL_IDEAS_ANSWER_MAX_PROTEIN_G = 1000;
export const MEAL_IDEAS_ANSWER_MAX_UNIT_INDEX = 2;

/**
 * Slot targets are rounded to these steps before they go into the inputs hash, so a gram of
 * protein of drift (a new weigh-in) does not regenerate a day's ideas.
 */
export const MEAL_IDEAS_HASH_STEP_PROTEIN_G = 5;
export const MEAL_IDEAS_HASH_STEP_CARBS_G = 10;
export const MEAL_IDEAS_HASH_STEP_KCAL = 50;
