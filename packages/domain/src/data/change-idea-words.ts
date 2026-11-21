import { Weekday } from '../enums/weekday.ts';

/**
 * The words the typed-idea matcher knows, as plain data in English and Greek. Everything is
 * compared after `normalizeIdeaText` (lower case, no accents, final sigma as sigma, letters and
 * digits only). A `stems` entry matches the start of a word; a `words` entry matches a whole
 * word. Wording that touches health is reviewed by Vang before it ships.
 */
export interface IdeaWordSet {
  stems: readonly string[];
  words: readonly string[];
}

/** Words that mean pain, injury or illness: the matcher never turns these into an Option. */
export const HEALTH_WORDS: IdeaWordSet = {
  stems: [
    // English
    'pain',
    'hurt',
    'injur',
    'sprain',
    'strain',
    'swollen',
    'swelling',
    'dizz',
    'faint',
    'fever',
    'nause',
    'sick',
    'ache',
    'aching',
    'breath',
    'chest',
    // Greek (no accents)
    'πονο',
    'πονα',
    'πονε',
    'τραυμ',
    'διαστρεμ',
    'πρηξ',
    'ζαλ',
    'λιποθυμ',
    'πυρετ',
    'ναυτι',
    'αρρωσ',
    'ασθεν',
    'αναπνο',
    'θωρακ',
  ],
  words: ['ill', 'illness', 'flu', 'unwell', 'torn', 'tear', 'αρρωστος', 'αρρωστη'],
};

/** Words that ask for a lighter day. */
export const LIGHTER_WORDS: IdeaWordSet = {
  stems: ['light', 'easy', 'easier', 'gentle', 'recover', 'ελαφρ', 'ευκολ', 'ξεκουρ', 'αναρρωσ'],
  words: ['rest'],
};

/** Words that keep the plan as it is. */
export const KEEP_WORDS: IdeaWordSet = {
  stems: ['keep', 'unchang', 'κρατ', 'αμετ', 'αφησ'],
  words: ['same', 'leave', 'planned', 'ιδιο', 'ιδια', 'οπως', 'καμια'],
};

/** Weekday names in English and Greek, by weekday. */
export const WEEKDAY_WORDS: Readonly<Record<Weekday, readonly string[]>> = {
  [Weekday.Mon]: ['monday', 'δευτερα'],
  [Weekday.Tue]: ['tuesday', 'τριτη'],
  [Weekday.Wed]: ['wednesday', 'τεταρτη'],
  [Weekday.Thu]: ['thursday', 'πεμπτη'],
  [Weekday.Fri]: ['friday', 'παρασκευη'],
  [Weekday.Sat]: ['saturday', 'σαββατο'],
  [Weekday.Sun]: ['sunday', 'κυριακη'],
};
