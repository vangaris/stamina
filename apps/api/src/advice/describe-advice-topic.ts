import { AdviceTopicKind, type AdviceTopic } from '@stamina/contracts';
import { ActivitySource, DAYS_IN_WEEK, EventKind, addDays, getIngredient } from '@stamina/domain';
import { and, eq, inArray } from 'drizzle-orm';
import { isNotCancelled } from '../activities/index.ts';
import { activity, exercise } from '../db/schema.ts';
import { readStoredWeeks } from '../program/read-stored-weeks.ts';
import type { UserTx } from '../db/types.ts';
import { readSession } from '../sessions/index.ts';
import type { AdviceTopicDescription } from './types.ts';

const ingredientNames = (ids: readonly string[]): string[] | null => {
  const names: string[] = [];
  for (const id of ids) {
    const ingredient = getIngredient(id);
    if (ingredient === undefined) return null;
    names.push(ingredient.names.en);
  }
  return names;
};

/** What an Event is called to the model: its kind only, never the sport, day or minutes. */
const EVENT_NAMES: Record<EventKind, string> = {
  [EventKind.Padel]: 'padel match',
  [EventKind.Competition]: 'competition',
  [EventKind.Tournament]: 'tournament',
  [EventKind.Other]: 'sports event',
};

/**
 * Turns the ids of a topic into the names the model may see, or `null` when an id is unknown (or
 * a Session is not the person's). Names only, in English: ingredient names, an exercise's name
 * with its easier and harder variants, a Session's focus with its exercises' names. Nothing about
 * the person goes in. Reads as the app role, so a Session of someone else is `null`.
 */
export async function describeAdviceTopic(
  tx: UserTx,
  userId: string,
  topic: AdviceTopic,
): Promise<AdviceTopicDescription | null> {
  switch (topic.kind) {
    case AdviceTopicKind.Plan:
      return { kind: topic.kind, names: [], related: [] };
    case AdviceTopicKind.Meal: {
      const names = ingredientNames(topic.ingredientIds);
      return names && { kind: topic.kind, names, related: [] };
    }
    case AdviceTopicKind.Food: {
      const names = ingredientNames([topic.ingredientId]);
      return names && { kind: topic.kind, names, related: [] };
    }
    case AdviceTopicKind.Session: {
      const detail = await readSession(tx, userId, topic.sessionId);
      if (detail === null) return null;
      return {
        kind: topic.kind,
        names: detail.exercises.map(({ name }) => name.en),
        related: [detail.focus],
      };
    }
    case AdviceTopicKind.Day: {
      const weeks = await readStoredWeeks(tx, userId);
      const row = weeks.flatMap((week) => week.sessions).find(({ date }) => date === topic.date);
      if (row === undefined) return { kind: topic.kind, names: [], related: ['rest day'] };
      const detail = await readSession(tx, userId, row.id);
      if (detail === null) return null;
      return {
        kind: topic.kind,
        names: detail.exercises.map(({ name }) => name.en),
        related: [detail.focus],
      };
    }
    case AdviceTopicKind.Week: {
      const weeks = await readStoredWeeks(tx, userId);
      const week = weeks.find(({ startsOn }) => startsOn === topic.startsOn);
      if (week === undefined) return null;
      const inWeek = week.sessions.filter(
        ({ date }) => date >= week.startsOn && date <= addDays(week.startsOn, DAYS_IN_WEEK - 1),
      );
      return { kind: topic.kind, names: [], related: inWeek.map(({ focus }) => focus) };
    }
    case AdviceTopicKind.Event: {
      const [row] = await tx
        .select({ eventKind: activity.eventKind })
        .from(activity)
        .where(
          and(
            eq(activity.id, topic.activityId),
            eq(activity.userId, userId),
            eq(activity.source, ActivitySource.Event),
            isNotCancelled(tx),
          ),
        );
      if (row?.eventKind == null) return null;
      return { kind: topic.kind, names: [EVENT_NAMES[row.eventKind]], related: [] };
    }
    case AdviceTopicKind.Exercise: {
      const [row] = await tx.select().from(exercise).where(eq(exercise.id, topic.exerciseId));
      if (row === undefined) return null;
      const variantIds = [row.easierId, row.harderId].filter((id): id is string => id !== null);
      const variants =
        variantIds.length === 0
          ? []
          : await tx.select().from(exercise).where(inArray(exercise.id, variantIds));
      const named = (id: string | null, label: string) => {
        const found = variants.find((variant) => variant.id === id);
        return found ? [`${label}: ${found.nameEn}`] : [];
      };
      return {
        kind: topic.kind,
        names: [row.nameEn],
        related: [...named(row.easierId, 'easier'), ...named(row.harderId, 'harder')],
      };
    }
  }
}
