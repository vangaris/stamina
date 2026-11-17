import { ChipGroupLayout } from './enums/chip-group-layout.ts';

/** How the options of each layout are arranged. */
export const CHIP_GROUP_LAYOUT_CLASSES: Record<ChipGroupLayout, string> = {
  [ChipGroupLayout.Chips]: 'flex flex-wrap gap-2',
  [ChipGroupLayout.Cards]: 'flex flex-col gap-2',
};
