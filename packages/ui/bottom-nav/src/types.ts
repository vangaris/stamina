import type { IconName } from '@stamina/ui-icon';

export interface BottomNavItem {
  id: string;
  label: string;
  href: string;
  /** An outline icon drawn above the label. It is decoration: the label stays and names the tab. */
  icon?: IconName;
}

export interface BottomNavProps {
  items: readonly BottomNavItem[];
  activeId: string;
  label: string;
}
