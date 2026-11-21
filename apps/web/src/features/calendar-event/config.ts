import { ActivityRejection } from '@stamina/contracts';
import { EventKind } from '@stamina/domain';
import { RoutePath } from '../../enums/route-path.ts';
import { EventMessageKey } from './enums/event-message-key.ts';

/** Where a person whose session has ended goes. */
export const ROUTE_WHEN_SIGNED_OUT = RoutePath.Start;

/** The kinds the sheet offers, in order. */
export const EVENT_KINDS: readonly EventKind[] = Object.values(EventKind);

/** What an Event lasts when the person has not said, in minutes (a match or a competition round). */
export const DEFAULT_EVENT_MINUTES = 90;

/** The minutes stepper moves by this much. */
export const EVENT_MINUTES_STEP = 15;

/** What the server's rejection says. */
export const MESSAGE_FOR_REJECTION: Record<ActivityRejection, EventMessageKey> = {
  [ActivityRejection.DateOutOfRange]: EventMessageKey.OutOfRange,
};
