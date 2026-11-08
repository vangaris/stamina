import { MINUTES_PER_HOUR } from '../config.ts';

/** A reminder time `HH:MM` (`REMINDER_TIME_PATTERN`) as minutes since midnight. */
export function reminderTimeMinutes(time: string): number {
  const [hours, minutes] = time.split(':').map(Number);
  return (hours ?? 0) * MINUTES_PER_HOUR + (minutes ?? 0);
}
