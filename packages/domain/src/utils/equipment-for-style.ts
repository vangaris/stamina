import { DEFAULT_EQUIPMENT, STYLE_EQUIPMENT } from '../config.ts';
import type { Equipment } from '../enums/equipment.ts';
import type { TrainingStyle } from '../enums/training-style.ts';

/** What the engine assumes a person has: the default kit, plus what their training style usually means. */
export function equipmentForStyle(style: TrainingStyle | undefined): readonly Equipment[] {
  if (style === undefined) return DEFAULT_EQUIPMENT;
  return [...new Set([...DEFAULT_EQUIPMENT, ...STYLE_EQUIPMENT[style]])];
}
