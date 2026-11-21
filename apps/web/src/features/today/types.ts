import type { Mediator } from '@stamina/app-core';
import type { MealLogStatus, SessionFocus, WaterAmount } from '@stamina/domain';
import type { Locale } from '@stamina/i18n';
import type { ActivityRowView, LoadSummaryView } from '../activity/index.ts';
import type { SessionProgress } from '../program/index.ts';
import type { RoutePath } from '../../enums/route-path.ts';
import type { MealSlotKind } from './enums/meal-slot-kind.ts';
import type { TimelineEntryKind } from './enums/timeline-entry-kind.ts';

/** Today's Session as the timeline shows it. */
export interface TimelineSession {
  id: string;
  focus: SessionFocus;
  minutes: number;
  progress: SessionProgress;
}

/** One meal slot of the day. Nutrition supplies these; Today only draws them. */
export interface TimelineMeal {
  id: string;
  slot: MealSlotKind;
  /** When it is eaten, as a minute of the day. */
  at: number;
  /** The meal idea for the slot, if there is one. */
  title: string | undefined;
  /** True when the idea was suggested by AI, which is then labelled. */
  suggestedByAi: boolean;
  /** What the person said about it, if they have. */
  status: MealLogStatus | null;
}

/** The data Nutrition adds to Today's timeline; nothing is drawn for what is left out. */
export interface TimelineExtras {
  meals?: readonly TimelineMeal[] | undefined;
}

export interface TimelineInput extends TimelineExtras {
  session?: TimelineSession | undefined;
  activities?: readonly ActivityRowView[] | undefined;
}

interface TimelineEntryBase {
  /** Stable across renders. */
  key: string;
  /** A minute of the day. Nothing: it has no time of its own and keeps its place in the source order. */
  at: number | undefined;
}

export type TimelineEntry =
  | (TimelineEntryBase & { kind: TimelineEntryKind.Session; session: TimelineSession })
  | (TimelineEntryBase & { kind: TimelineEntryKind.Activity; activity: ActivityRowView })
  | (TimelineEntryBase & { kind: TimelineEntryKind.MealSlot; meal: TimelineMeal })
  | (TimelineEntryBase & { kind: TimelineEntryKind.WindDown });

export interface UseTodayOptions {
  /** Called when the person must sign in again. */
  onNavigate: (path: RoutePath) => void;
  /** Defaults to the app mediator. */
  mediator?: Mediator;
  /** The time now, for "today" on the person's calendar. Defaults to the browser's clock. */
  now?: () => Date;
  /** The meals to draw, read each time the timeline is built. */
  extras?: () => TimelineExtras;
}

export interface TodayHeaderProps {
  /** `YYYY-MM-DD`. */
  date: string;
  locale: Locale;
  /** This week's Load and the person's usual, once the week is known. */
  summary: LoadSummaryView | undefined;
  /** Shown inside the Calendar's Day view, whose own heading names the page: no `h1` here. */
  embedded?: boolean;
}

export interface TodayContainerProps {
  /** Shown inside the Calendar's Day view: the page already has its `h1`, so Today adds none. */
  embedded?: boolean;
}

export interface TodayTimelineProps {
  entries: readonly TimelineEntry[];
  locale: Locale;
}

export interface TimelineSessionEntryProps {
  session: TimelineSession;
}

export interface TimelineActivityEntryProps {
  activity: ActivityRowView;
}

export interface TimelineMealEntryProps {
  meal: TimelineMeal;
}

/** Water drunk so far today against the day's target, in millilitres. */
export interface TodayWaterBarProps {
  ml: number;
  targetMl: number;
}

export interface TodayWaterBarEmits {
  (event: 'log', amount: WaterAmount): void;
}
