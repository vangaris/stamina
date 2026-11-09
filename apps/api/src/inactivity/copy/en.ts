import type { InactivityCopy } from '../types.ts';

/** Fixed text: the warning carries a date and nothing else about the person. */
export const EN_INACTIVITY_COPY: InactivityCopy = {
  subject: ({ date }) => `Your Stamina account will be deleted on ${date}`,
  body: ({ date, months }) =>
    `You have not opened Stamina for a long time. To protect your privacy, we delete accounts that stay unused for ${months} months, together with everything saved in them: your profile, your training Sessions, Check-ins and logs.\n\nYour Stamina account will be deleted on ${date}.`,
  keep: 'To keep your account, just open Stamina before that date. Signing in is enough. If you would like a copy of your data first, you can export it in the app.',
  openApp: 'Open Stamina',
  footer:
    'You get this email because you have a Stamina account. If you no longer want it, you do not need to do anything.',
};
