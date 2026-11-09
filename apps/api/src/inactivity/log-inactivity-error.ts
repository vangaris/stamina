import { INACTIVITY_ERROR_EVENT, UNKNOWN_ERROR_TYPE } from './config.ts';

/** Logs that one account's warning threw: the event and the error's class name, never the message (it can carry an address). */
export function logInactivityError(error: unknown): void {
  const errorType = error instanceof Error ? error.constructor.name : UNKNOWN_ERROR_TYPE;
  console.log(JSON.stringify({ event: INACTIVITY_ERROR_EVENT, error_type: errorType }));
}
