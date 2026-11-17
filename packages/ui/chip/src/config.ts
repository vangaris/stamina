import { ChipShape } from './enums/chip-shape.ts';

/** Size, alignment and corners of each shape. */
export const CHIP_SHAPE_CLASSES: Record<ChipShape, string> = {
  [ChipShape.Pill]: 'justify-center rounded-pill px-4 text-sm',
  [ChipShape.Card]: 'w-full justify-start rounded-lg px-4 py-3 text-left text-base',
};

export const CHIP_SELECTED_CLASSES = 'border-accent bg-accent-soft text-on-accent-soft';
export const CHIP_UNSELECTED_CLASSES =
  'border-border-strong bg-surface text-text hover:bg-surface-sunken';
