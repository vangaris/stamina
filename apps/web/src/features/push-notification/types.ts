import type { PushLanguage } from './enums/push-language.ts';

/** What a reminder push carries (and so what the notification shows): fixed text and a path, never a score. */
export interface PushPayload {
  title: string;
  body: string;
  /** Where a tap goes: a path on this origin. */
  url: string;
}

/** An open window of the app, as the worker's clients API hands it over. */
export interface WindowClientLike {
  url: string;
  focus(): Promise<unknown>;
  navigate(url: string): Promise<unknown>;
}

/** The part of the worker's `clients` the tap handler uses. */
export interface WindowClientsLike {
  matchAll(options: { type: 'window'; includeUncontrolled: boolean }): Promise<WindowClientLike[]>;
  openWindow(url: string): Promise<unknown>;
}

export interface FocusOrOpenWindowOptions {
  clients: WindowClientsLike;
  /** The app's origin; only a window on it is reused. */
  origin: string;
  /** Where the tap goes (absolute URL on the app's origin). */
  target: string;
}

/** The text shown when a push arrives empty or unreadable. */
export type PushFallbackCopy = Record<PushLanguage, Pick<PushPayload, 'title' | 'body'>>;
