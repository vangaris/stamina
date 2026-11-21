import type { TagTone } from './enums/tag-tone.ts';

export interface TagProps {
  /** Which colour family the tag takes. The label (the slot) is what carries the meaning. */
  tone: TagTone;
}
