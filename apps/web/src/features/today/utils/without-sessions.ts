import { TimelineEntryKind } from '../enums/timeline-entry-kind.ts';
import type { TimelineEntry } from '../types.ts';

/** The timeline without Sessions: the "Up next" card on top already shows and starts them. */
export function withoutSessions(entries: readonly TimelineEntry[]): TimelineEntry[] {
  return entries.filter((entry) => entry.kind !== TimelineEntryKind.Session);
}
