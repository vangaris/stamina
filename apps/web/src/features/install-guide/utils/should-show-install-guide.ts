import { DevicePlatform, detectDevicePlatform, type DeviceHost } from '../../reminders/index.ts';

/**
 * Whether to show the Add to Home Screen guide: on an iPhone or iPad that runs the app in a
 * browser tab. iOS reminders (push) and reliable storage need the app on the Home Screen; other
 * phones install from the browser's own prompt, and an installed app has nothing to add.
 */
export function shouldShowInstallGuide(host: DeviceHost): boolean {
  const { platform, standalone } = detectDevicePlatform(host);
  return platform === DevicePlatform.Ios && !standalone;
}
