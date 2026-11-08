import type { ReminderCopy } from '../types.ts';

/** Fixed text in informal «εσύ»: a reminder never carries a score, a Check-in answer or anything else about the person. */
export const EL_REMINDER_COPY: ReminderCopy = {
  title: 'Ώρα για το καθημερινό σου Check-in',
  body: 'Θέλει ένα λεπτό. Άνοιξε το Stamina και γράψε πώς νιώθεις σήμερα.',
  subject: 'Ώρα για το καθημερινό σου Check-in',
  openApp: 'Άνοιξε το Stamina',
  footer:
    'Παίρνεις αυτό το μήνυμα επειδή ενεργοποίησες την καθημερινή υπενθύμιση Check-in στο Stamina. Μπορείς να την αλλάξεις ή να την κλείσεις μέσα στην εφαρμογή.',
};
