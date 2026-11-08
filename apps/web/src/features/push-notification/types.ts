import type { PushLanguage } from './enums/push-language.ts';

/** What a reminder push carries (and so what the notification shows): fixed text and a path, never a score. */
export interface PushPayload {
  title: string;
  body: string;
  /** Where a tap goes: a path on this origin. */
  url: string;
}

/** The text shown when a push arrives empty or unreadable. */
export type PushFallbackCopy = Record<PushLanguage, Pick<PushPayload, 'title' | 'body'>>;
