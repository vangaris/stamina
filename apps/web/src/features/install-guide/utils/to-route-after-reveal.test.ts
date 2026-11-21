import { describe, expect, it } from 'vitest';
import { RoutePath } from '../../../enums/route-path.ts';
import { DESKTOP_USER_AGENT, IPHONE_USER_AGENT, makeHost } from '../testing/make-host.ts';
import { toRouteAfterReveal } from './to-route-after-reveal.ts';

describe('toRouteAfterReveal', () => {
  it('sends an iPhone in a browser tab to the install guide', () => {
    expect(toRouteAfterReveal(makeHost({ userAgent: IPHONE_USER_AGENT }))).toBe(
      RoutePath.InstallGuide,
    );
  });

  it('sends an installed iPhone straight to Today', () => {
    expect(
      toRouteAfterReveal(makeHost({ userAgent: IPHONE_USER_AGENT, navigatorStandalone: true })),
    ).toBe(RoutePath.Calendar);
  });

  it('sends everyone else straight to Today', () => {
    expect(toRouteAfterReveal(makeHost({ userAgent: DESKTOP_USER_AGENT }))).toBe(
      RoutePath.Calendar,
    );
  });
});
