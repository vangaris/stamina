import type { IconName } from './enums/icon-name.ts';

export interface IconProps {
  /** Which icon to draw. Icons are decoration: the control around one carries the accessible name. */
  name: IconName;
}
