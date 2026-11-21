import { TagTone } from './enums/tag-tone.ts';

/** Colours of each tone: a soft fill with its readable text and a stronger edge. */
export const TAG_TONE_CLASSES: Record<TagTone, string> = {
  [TagTone.Lower]: 'border-session-lower bg-session-lower-soft text-on-session-lower-soft',
  [TagTone.Upper]: 'border-session-upper bg-session-upper-soft text-on-session-upper-soft',
  [TagTone.Recovery]:
    'border-session-recovery bg-session-recovery-soft text-on-session-recovery-soft',
};
