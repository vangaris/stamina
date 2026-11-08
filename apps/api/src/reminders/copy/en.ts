import type { ReminderCopy } from '../types.ts';

/** Fixed text: a reminder never carries a score, a Check-in answer or anything else about the person. */
export const EN_REMINDER_COPY: ReminderCopy = {
  title: 'Time for your daily check-in',
  body: 'It takes a minute. Open Stamina to log how today feels.',
  subject: 'Time for your daily check-in',
  openApp: 'Open Stamina',
  footer:
    'You get this because you turned on the daily check-in reminder in Stamina. You can change or turn it off in the app.',
};
