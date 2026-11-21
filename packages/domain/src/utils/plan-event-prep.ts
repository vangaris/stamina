import {
  EVENT_BUILD_DAYS,
  EVENT_PREP_LOAD_CAP,
  EVENT_PREP_MAX_SETS,
  EVENT_TAPER_DAYS,
} from '../config.ts';
import { EventPrepBlock } from '../enums/event-prep-block.ts';
import { EventPrepKind } from '../enums/event-prep-kind.ts';
import { SessionFocus } from '../enums/session-focus.ts';
import { SessionSlot } from '../enums/session-slot.ts';
import type { AdaptationSession, GeneratedExercise, RevisedSession } from '../types.ts';
import { addDays } from './add-days.ts';
import { compareText } from './compare-text.ts';
import { lightenExercises } from './lighten-exercises.ts';
import { reviseSession } from './revise-session.ts';
import { weekStartOf } from './week-start-of.ts';

/** One Session prep would change, and what it did to its sets. */
export interface EventPrepChange {
  kind: EventPrepKind;
  revision: RevisedSession;
  setsBefore: number;
  setsAfter: number;
}

export type EventPrepPlan =
  { status: 'blocked'; reason: EventPrepBlock } | { status: 'ready'; changes: EventPrepChange[] };

export interface EventPrepInput {
  /** Every stored Session of the Program, current revisions, from the weeks around the event. */
  sessions: readonly AdaptationSession[];
  /** The tournament's day, `YYYY-MM-DD`. */
  eventDate: string;
  /** The person's day. */
  today: string;
  /** The first day of any stored week: weeks are counted from it in sevens. */
  weekAnchor: string;
  /** Limited mode: prep never runs. */
  limited: boolean;
}

const totalSets = (exercises: readonly GeneratedExercise[]) =>
  exercises.reduce((sum, { sets }) => sum + sets, 0);

/**
 * How the weeks toward a tournament are reshaped, from the Sessions as they are stored. The days
 * just before the event are eased off (the taper: `lightenExercises`, one set fewer and one more
 * rep in reserve). In the `EVENT_BUILD_DAYS` before the taper a week may add sets to the main
 * lifts, but only up to `EVENT_PREP_LOAD_CAP` of that week's planned sets (rounded down, so a
 * small week adds nothing), at most one set per exercise, never past `EVENT_PREP_MAX_SETS`, and
 * never to a Recovery Session. A Session already started or finished, or dated before today, is
 * never touched. Limited mode, or an event that is today or past, blocks everything. Pure and
 * deterministic; nothing here stores anything. Safety vetoes the rules cannot see (a pause, a
 * Screening that turned Nutrition off) are the caller's, as `EventPrepBlock`.
 */
export function planEventPrep({
  sessions,
  eventDate,
  today,
  weekAnchor,
  limited,
}: EventPrepInput): EventPrepPlan {
  if (limited) return { status: 'blocked', reason: EventPrepBlock.Limited };
  if (eventDate <= today) return { status: 'blocked', reason: EventPrepBlock.TooLate };

  const taperFrom = addDays(eventDate, -EVENT_TAPER_DAYS);
  const buildFrom = addDays(taperFrom, -EVENT_BUILD_DAYS);
  const open = sessions
    .filter(
      (session) =>
        !session.finished && !session.started && session.date >= today && session.date < eventDate,
    )
    .sort((a, b) => compareText(a.date, b.date) || compareText(a.id, b.id));

  const changes: EventPrepChange[] = [];

  for (const session of open.filter(({ date }) => date >= taperFrom)) {
    const lighter = lightenExercises(session.exercises);
    if (lighter === null) continue;
    changes.push({
      kind: EventPrepKind.Taper,
      revision: reviseSession(session, { exercises: lighter }),
      setsBefore: totalSets(session.exercises),
      setsAfter: totalSets(lighter),
    });
  }

  const allowance = new Map<string, number>();
  for (const session of open.filter(({ date }) => date >= buildFrom && date < taperFrom)) {
    if (session.focus === SessionFocus.Recovery) continue;
    const week = weekStartOf(weekAnchor, session.date);
    if (!allowance.has(week)) {
      const planned = sessions
        .filter(({ date }) => weekStartOf(weekAnchor, date) === week)
        .reduce((sum, { exercises }) => sum + totalSets(exercises), 0);
      allowance.set(week, Math.floor(planned * EVENT_PREP_LOAD_CAP));
    }
    let left = allowance.get(week)!;
    const exercises = session.exercises.map((exercise) => {
      if (left <= 0 || exercise.slot !== SessionSlot.MainStrength) return exercise;
      if (exercise.sets >= EVENT_PREP_MAX_SETS) return exercise;
      left -= 1;
      return { ...exercise, sets: exercise.sets + 1 };
    });
    const added = allowance.get(week)! - left;
    allowance.set(week, left);
    if (added === 0) continue;
    changes.push({
      kind: EventPrepKind.Build,
      revision: reviseSession(session, { exercises }),
      setsBefore: totalSets(session.exercises),
      setsAfter: totalSets(exercises),
    });
  }

  return { status: 'ready', changes };
}
