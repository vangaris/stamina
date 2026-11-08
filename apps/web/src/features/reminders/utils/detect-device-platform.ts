import {
  IOS_USER_AGENT,
  IPADOS_MIN_TOUCH_POINTS,
  MAC_USER_AGENT,
  STANDALONE_DISPLAY_QUERY,
} from '../config.ts';
import { DevicePlatform } from '../enums/device-platform.ts';
import type { DeviceHost, DevicePlatformInfo } from '../types.ts';

/**
 * Which phone this is and whether the app runs from the Home Screen. iOS is an iPhone, an iPod or
 * an iPad, including an iPad that presents itself as a Mac (it is the Mac user agent with a touch
 * screen). Standalone is Safari's `navigator.standalone` or the `display-mode: standalone` media
 * query, which an installed app matches on every browser.
 */
export function detectDevicePlatform(host: DeviceHost): DevicePlatformInfo {
  const { navigator } = host;
  const { userAgent, maxTouchPoints } = navigator;
  const ios =
    IOS_USER_AGENT.test(userAgent) ||
    (MAC_USER_AGENT.test(userAgent) && maxTouchPoints >= IPADOS_MIN_TOUCH_POINTS);
  return {
    platform: ios ? DevicePlatform.Ios : DevicePlatform.Other,
    standalone: navigator.standalone === true || host.matchMedia(STANDALONE_DISPLAY_QUERY).matches,
  };
}
