import type { ChipMode } from './enums/chip-mode.ts';
import type { ChipShape } from './enums/chip-shape.ts';

export interface ChipProps {
  selected?: boolean;
  /**
   * How assistive tech announces it: a standalone `toggle` ("pressed"), or one option of a
   * `radio` / `check` group (ChipGroup sets these).
   */
  mode?: ChipMode;
  disabled?: boolean;
  /** A compact `pill` (default) or a full-width `card`. */
  shape?: ChipShape;
}
