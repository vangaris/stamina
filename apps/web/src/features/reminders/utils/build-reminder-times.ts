import { REMINDER_SLOT_MINUTES } from '@stamina/domain';
import { MINUTES_PER_DAY, MINUTES_PER_HOUR, TIME_DIGITS } from '../config.ts';

const pad = (value: number) => String(value).padStart(TIME_DIGITS, '0');

/**
 * Every time a reminder can be set to, `HH:MM`, from 00:00 on every `slotMinutes` (the sender's
 * slot, a quarter hour) to the last slot before midnight.
 */
export function buildReminderTimes(slotMinutes: number = REMINDER_SLOT_MINUTES): string[] {
  return Array.from({ length: Math.floor(MINUTES_PER_DAY / slotMinutes) }, (_, slot) => {
    const minutes = slot * slotMinutes;
    return `${pad(Math.floor(minutes / MINUTES_PER_HOUR))}:${pad(minutes % MINUTES_PER_HOUR)}`;
  });
}
