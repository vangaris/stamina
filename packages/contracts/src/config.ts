/**
 * Control, format (zero-width, bidi) and line/paragraph separator characters, and the blank
 * "filler" letters: none of them shows, so a name made of them would be invisible catalogue text.
 */
export const INVISIBLE_CHARACTER = /[\p{Cc}\p{Cf}\p{Zl}\p{Zp}\u115f\u1160\u3164\uffa0]/u;

/**
 * Longest ingredient or template id the API accepts. Ids are checked for shape only, never against
 * the bundled food data: a newer app may log a dish this server's data does not have yet.
 */
export const FOOD_ID_MAX_LENGTH = 64;

/** Longest title and longest preparation note an AI meal idea carries. */
export const MEAL_IDEA_TITLE_MAX_LENGTH = 80;
export const MEAL_IDEA_NOTE_MAX_LENGTH = 200;

/** Longest an email address may be (RFC 5321). */
export const MAX_EMAIL_LENGTH = 254;
/** A Web Push endpoint is a long URL; the keys are base64url, 65 and 16 bytes. */
export const MAX_PUSH_ENDPOINT_LENGTH = 2048;
export const MAX_PUSH_KEY_LENGTH = 128;
export const BASE64_URL = /^[A-Za-z0-9_-]+$/;
/** The only protocol a push endpoint may have. */
export const PUSH_ENDPOINT_PROTOCOL = /^https$/;

/** Longest exercise library id the API accepts (ids are checked against the library when saved). */
export const EXERCISE_ID_MAX_LENGTH = 100;

/** The longest Advice answer, in characters: a short plain reply, never an essay. */
export const ADVICE_ANSWER_MAX_LENGTH = 500;

/** The longest typed idea the Change flow reads; it is never stored. */
export const TYPED_IDEA_MAX_LENGTH = 200;

/** The longest Option id (`move:YYYY-MM-DD` is the longest the rules make). */
export const CHANGE_OPTION_ID_MAX_LENGTH = 40;

/** The most ingredient ids one meal topic names (a meal has two to ten portions). */
export const MAX_ADVICE_MEAL_INGREDIENTS = 10;
