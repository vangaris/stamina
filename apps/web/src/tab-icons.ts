import { IconName } from '@stamina/ui-icon';
import { TabId } from './enums/tab-id.ts';

/**
 * The icon drawn above each tab label. Kept out of `config.ts` and `router.ts`: the Vite config
 * loads those through Node, which cannot load a UI package.
 */
export const TAB_ICONS: Readonly<Record<TabId, IconName>> = {
  [TabId.Today]: IconName.Today,
  [TabId.Calendar]: IconName.Calendar,
  [TabId.Session]: IconName.Session,
  [TabId.Meals]: IconName.Meals,
  [TabId.Progress]: IconName.Progress,
};
