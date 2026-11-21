import type { EventPrepChangeView } from '@stamina/contracts';
import type { EventPrepChange } from '@stamina/domain';

/** A planned change as the draft shows it: the Session it replaces, its day and its sets before and after. */
export function toPrepChangeView({
  kind,
  revision,
  setsBefore,
  setsAfter,
}: EventPrepChange): EventPrepChangeView {
  return { sessionId: revision.supersedes!, date: revision.date, kind, setsBefore, setsAfter };
}
