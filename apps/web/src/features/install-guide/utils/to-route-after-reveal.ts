import { RoutePath } from '../../../enums/route-path.ts';
import type { DeviceHost } from '../../reminders/index.ts';
import { shouldShowInstallGuide } from './should-show-install-guide.ts';

/** Where "Continue" on the reveal goes: the install guide for iOS in a browser tab, Today for everyone else. */
export function toRouteAfterReveal(host: DeviceHost): RoutePath {
  return shouldShowInstallGuide(host) ? RoutePath.InstallGuide : RoutePath.Calendar;
}
