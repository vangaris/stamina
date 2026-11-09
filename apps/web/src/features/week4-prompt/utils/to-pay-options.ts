import type { ChipGroupOption } from '@stamina/ui-chip-group';
import { toOptions } from '../../onboarding/index.ts';
import { PAY_ANSWERS, PAY_LABEL_KEYS } from '../config.ts';

/** The "would you pay" chips, labelled in the person's language. */
export function toPayOptions(t: (key: string) => string): ChipGroupOption[] {
  return toOptions(PAY_ANSWERS, (answer) => t(PAY_LABEL_KEYS[answer]));
}
