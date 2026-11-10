import type { ChipGroupOption } from '@stamina/ui-chip-group';
import { toOptions } from '../../onboarding/index.ts';
import { NPS_SCORES } from '../config.ts';

/** The 0 to 10 chips, each labelled with its own number. */
export function toNpsOptions(): ChipGroupOption[] {
  return toOptions(NPS_SCORES, (score) => String(score));
}
