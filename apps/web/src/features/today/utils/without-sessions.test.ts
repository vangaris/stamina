import { describe, expect, it } from 'vitest';
import { TimelineEntryKind } from '../enums/timeline-entry-kind.ts';
import type { TimelineEntry } from '../types.ts';
import { withoutSessions } from './without-sessions.ts';

const entry = (kind: TimelineEntryKind, at: number) => ({ kind, at }) as unknown as TimelineEntry;

describe('withoutSessions', () => {
  it('drops Sessions and keeps every other entry in order', () => {
    const entries = [
      entry(TimelineEntryKind.MealSlot, 480),
      entry(TimelineEntryKind.Session, 1080),
      entry(TimelineEntryKind.Activity, 1140),
      entry(TimelineEntryKind.WindDown, 1350),
    ];

    expect(withoutSessions(entries).map(({ kind }) => kind)).toEqual([
      TimelineEntryKind.MealSlot,
      TimelineEntryKind.Activity,
      TimelineEntryKind.WindDown,
    ]);
  });

  it('is empty for an empty timeline', () => {
    expect(withoutSessions([])).toEqual([]);
  });
});
