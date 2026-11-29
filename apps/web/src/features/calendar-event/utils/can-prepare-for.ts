import { EventKind } from '@stamina/domain';

/**
 * Whether an Event gets the Prepare button: a tournament, and only once tournament preparation is
 * reviewed (`reviewed`, the rules' `EVENT_PREP_REVIEWED`, the caller's to pass in).
 */
export function canPrepareFor(kind: EventKind, reviewed: boolean): boolean {
  return reviewed && kind === EventKind.Tournament;
}
