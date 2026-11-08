import { describe, expect, it } from 'vitest';
import { DESKTOP_USER_AGENT, IPHONE_USER_AGENT, makeHost } from '../testing/make-host.ts';
import { shouldShowInstallGuide } from './should-show-install-guide.ts';

describe('shouldShowInstallGuide', () => {
  it('shows it to an iPhone in a browser tab', () => {
    expect(shouldShowInstallGuide(makeHost({ userAgent: IPHONE_USER_AGENT }))).toBe(true);
    expect(
      shouldShowInstallGuide(
        makeHost({ userAgent: IPHONE_USER_AGENT, navigatorStandalone: false }),
      ),
    ).toBe(true);
  });

  it('does not show it once the app runs from the Home Screen', () => {
    expect(
      shouldShowInstallGuide(makeHost({ userAgent: IPHONE_USER_AGENT, navigatorStandalone: true })),
    ).toBe(false);
    expect(
      shouldShowInstallGuide(
        makeHost({ userAgent: IPHONE_USER_AGENT, displayModeStandalone: true }),
      ),
    ).toBe(false);
  });

  it('does not show it on any other phone or on a computer', () => {
    expect(shouldShowInstallGuide(makeHost({ userAgent: DESKTOP_USER_AGENT }))).toBe(false);
  });
});
