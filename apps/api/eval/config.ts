import { AiProviderName } from '../src/ai/index.ts';
import { EvalProvider } from './enums/eval-provider.ts';
import { fileURLToPath } from 'node:url';
import { Locale } from '@stamina/i18n';

/** Spec "Outside the seams": a prompt change must keep at least 98 % of first answers valid. */
export const PASS_RATE_THRESHOLD = 0.98;

export const SESSION_PICKS_CASES_FILE = fileURLToPath(
  new URL('./cases/session-picks.json', import.meta.url),
);

export const MEAL_IDEAS_CASES_FILE = fileURLToPath(
  new URL('./cases/meal-ideas.json', import.meta.url),
);

export const ADVICE_CASES_FILE = fileURLToPath(new URL('./cases/advice.json', import.meta.url));

/** The headings of the reports. */
export const SESSION_PICKS_REPORT_TITLE = 'Session picks evaluation';
export const MEAL_IDEAS_REPORT_TITLE = 'Meal ideas evaluation';
export const ADVICE_REPORT_TITLE = 'Advice evaluation';

/** The model name shown in a report for the offline harness provider. */
export const HARNESS_MODEL = 'harness-first-candidates';

/**
 * How the offline harness builds a meal idea: it takes one of the most protein-dense ingredients
 * of the prompt's catalogue and a second ingredient of the catalogue, and sizes them to land within
 * this share of the slot's protein and within `HARNESS_ENERGY_TOLERANCE` of its kcal.
 */
export const HARNESS_PROTEIN_TOLERANCE = 0.1;
/** The share of the slot's kcal the harness's meal may be off by (inside the rules' own bound). */
export const HARNESS_ENERGY_TOLERANCE = 0.25;
/** The shares of the slot's protein the harness tries, in turn, for its first ingredient. */
export const HARNESS_PRIMARY_PROTEIN_SHARES = [0.7, 0.9, 0.5, 0.3];
/** How many of the most protein-dense ingredients the harness chooses its first from. */
export const HARNESS_POOL_SIZE = 12;
/** The household amounts the harness tries: multiples of this many units up to the maximum. */
export const HARNESS_UNIT_STEP = 0.5;
export const HARNESS_MAX_UNITS = 20;
/** The harness's fixed, neutral title and note per language. */
export const HARNESS_MEAL_TEXT: Record<Locale, { title: string; note: string }> = {
  [Locale.En]: { title: 'Simple plate', note: 'Put it together and enjoy.' },
  [Locale.El]: { title: 'Απλό πιάτο', note: 'Συνδύασέ τα και απόλαυσε.' },
};

/** The offline harness's fixed, neutral Advice answer per language: no number, no advice term. */
export const HARNESS_ADVICE_TEXT: Record<Locale, string> = {
  [Locale.En]: 'It keeps things simple and steady, so you can enjoy it and recover well.',
  [Locale.El]:
    'Κρατά τα πράγματα απλά και σταθερά, ώστε να το απολαμβάνεις και να ανακάμπτεις καλά.',
};

export const MICRO_USD_PER_USD = 1_000_000;
/** Decimal places of the cost line of a report (millionths of a dollar). */
export const REPORT_COST_DECIMALS = 6;

/** The evaluation provider label for each AI provider the selector can build. */
export const EVAL_PROVIDER_OF: Readonly<Record<AiProviderName, EvalProvider>> = {
  [AiProviderName.WorkersAi]: EvalProvider.WorkersAi,
  [AiProviderName.Anthropic]: EvalProvider.Anthropic,
};
