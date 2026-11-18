import type { Mediator } from '@stamina/app-core';
import type { Locale } from '@stamina/i18n';
import type { RoutePath } from '../../enums/route-path.ts';

/** One exercise as the picker lists it: the id a dislike is stored by and the name to read. */
export interface ExerciseOption {
  id: string;
  label: string;
}

export interface ExercisePickerProps {
  /** The exercises to list (already filtered by the search). */
  options: readonly ExerciseOption[];
  /** The ids ticked. */
  selected: readonly string[];
  /** No more can be ticked (the limit is reached); ticked ones can still be unticked. */
  full: boolean;
}

export interface ExercisePickerEmits {
  (event: 'toggle', id: string): void;
}

export interface UseExerciseChoicesOptions {
  /** Called when the person must sign in again. */
  onNavigate: (path: RoutePath) => void;
  /** The person's language, for names and search. */
  locale: () => Locale;
  /** Defaults to the app mediator. */
  mediator?: Mediator;
}

export type UseExerciseDislikesOptions = UseExerciseChoicesOptions;

/** The part of `Storage` the pending picks use; `sessionStorage` in the app. */
export type PendingPicksStorage = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

/**
 * The exercises picked in onboarding, kept on this device until the person has given the
 * health-data consent: an exercise dislike is health data, so nothing is sent before then.
 */
export interface PendingPicksStore {
  /** The ids held; none when nothing is held or the stored value is not a list of ids. */
  read(): string[];
  /** Holds these ids, replacing any held; an empty list holds nothing. */
  save(exerciseIds: readonly string[]): void;
  clear(): void;
}
