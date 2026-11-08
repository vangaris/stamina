import type { RoutePath } from '../../enums/route-path.ts';
import type { DeviceHost } from '../reminders/index.ts';

export interface UseInstallGuideOptions {
  /** Called to leave the guide: to Today, whether it was followed or skipped. */
  onNavigate: (path: RoutePath) => void;
  /** Defaults to the browser's `window`. */
  host?: DeviceHost;
}
