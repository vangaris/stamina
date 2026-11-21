import { RoutePath } from '../../enums/route-path.ts';
import { InstallGuideReason } from './enums/install-guide-reason.ts';
import { InstallGuideStep } from './enums/install-guide-step.ts';

export const INSTALL_GUIDE_STEPS: readonly InstallGuideStep[] = [
  InstallGuideStep.Share,
  InstallGuideStep.Add,
  InstallGuideStep.Open,
];

export const INSTALL_GUIDE_REASONS: readonly InstallGuideReason[] = [
  InstallGuideReason.Reminders,
  InstallGuideReason.Storage,
];

/** Where the guide leaves to, whether it was followed or skipped. */
export const ROUTE_AFTER_INSTALL_GUIDE = RoutePath.Calendar;

/** The icon of the Share button, drawn in the guide: a square open at the top with an arrow rising from it. */
export const SHARE_ICON_PATHS = {
  box: 'M8 10H7a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7a2 2 0 0 0-2-2h-1',
  arrow: 'M12 15V3m0 0L8.5 6.5M12 3l3.5 3.5',
} as const;
