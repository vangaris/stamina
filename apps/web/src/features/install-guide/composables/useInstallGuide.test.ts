import { describe, expect, it, vi } from 'vitest';
import { RoutePath } from '../../../enums/route-path.ts';
import { DESKTOP_USER_AGENT, IPHONE_USER_AGENT, makeHost } from '../testing/make-host.ts';
import { useInstallGuide } from './useInstallGuide.ts';

function setup(userAgent: string, navigatorStandalone?: boolean) {
  const onNavigate = vi.fn();
  const host = makeHost({
    userAgent,
    ...(navigatorStandalone === undefined ? {} : { navigatorStandalone }),
  });
  return { flow: useInstallGuide({ onNavigate, host }), onNavigate };
}

describe('useInstallGuide', () => {
  it('stays on the guide for an iPhone in a browser tab', () => {
    const { flow, onNavigate } = setup(IPHONE_USER_AGENT);

    flow.check();

    expect(onNavigate).not.toHaveBeenCalled();
  });

  it('goes on to Today with Done', () => {
    const { flow, onNavigate } = setup(IPHONE_USER_AGENT);

    flow.done();

    expect(onNavigate).toHaveBeenCalledWith(RoutePath.Calendar);
  });

  it('goes on to Today with Skip', () => {
    const { flow, onNavigate } = setup(IPHONE_USER_AGENT);

    flow.skip();

    expect(onNavigate).toHaveBeenCalledWith(RoutePath.Calendar);
  });

  it.each([
    ['an installed iPhone', IPHONE_USER_AGENT, true],
    ['a computer', DESKTOP_USER_AGENT, undefined],
  ])(
    'leaves for Today at once on %s, where the steps make no sense',
    (_name, agent, standalone) => {
      const { flow, onNavigate } = setup(agent, standalone);

      flow.check();

      expect(onNavigate).toHaveBeenCalledWith(RoutePath.Calendar);
    },
  );
});
