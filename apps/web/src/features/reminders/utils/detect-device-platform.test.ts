import { describe, expect, it } from 'vitest';
import { DevicePlatform } from '../enums/device-platform.ts';
import {
  ANDROID_USER_AGENT,
  IPHONE_USER_AGENT,
  MACINTOSH_USER_AGENT,
  makeDeviceHost,
} from '../testing/make-device-host.ts';
import { detectDevicePlatform } from './detect-device-platform.ts';

const detect = (options: Parameters<typeof makeDeviceHost>[0]) =>
  detectDevicePlatform(makeDeviceHost(options).host);

describe('detectDevicePlatform', () => {
  it('knows an iPhone in a browser tab', () => {
    expect(detect({ userAgent: IPHONE_USER_AGENT, navigatorStandalone: false })).toEqual({
      platform: DevicePlatform.Ios,
      standalone: false,
    });
  });

  it('knows an iPhone opened from the Home Screen by navigator.standalone', () => {
    expect(detect({ userAgent: IPHONE_USER_AGENT, navigatorStandalone: true })).toEqual({
      platform: DevicePlatform.Ios,
      standalone: true,
    });
  });

  it('knows an installed app by the display-mode media query', () => {
    expect(detect({ userAgent: IPHONE_USER_AGENT, displayModeStandalone: true })).toEqual({
      platform: DevicePlatform.Ios,
      standalone: true,
    });
  });

  it('takes a Mac with a touch screen for an iPad, and one without for a Mac', () => {
    expect(detect({ userAgent: MACINTOSH_USER_AGENT, maxTouchPoints: 5 }).platform).toBe(
      DevicePlatform.Ios,
    );
    expect(detect({ userAgent: MACINTOSH_USER_AGENT, maxTouchPoints: 0 }).platform).toBe(
      DevicePlatform.Other,
    );
  });

  it('knows any other phone, in a tab or installed', () => {
    expect(detect({ userAgent: ANDROID_USER_AGENT })).toEqual({
      platform: DevicePlatform.Other,
      standalone: false,
    });
    expect(detect({ userAgent: ANDROID_USER_AGENT, displayModeStandalone: true })).toEqual({
      platform: DevicePlatform.Other,
      standalone: true,
    });
  });

  it('does not take a browser without navigator.standalone for an installed app', () => {
    expect(detect({ userAgent: IPHONE_USER_AGENT }).standalone).toBe(false);
  });
});
