import { REMINDER_ERROR_EVENT, UNKNOWN_ERROR_TYPE } from './config.ts';

/**
 * Logs that one person's reminder threw: the event and the error's class name, nothing else. The
 * message is left out on purpose (it can carry a query string, an address or an endpoint).
 */
export function logReminderError(error: unknown): void {
  const errorType = error instanceof Error ? error.constructor.name : UNKNOWN_ERROR_TYPE;
  console.log(JSON.stringify({ event: REMINDER_ERROR_EVENT, error_type: errorType }));
}
