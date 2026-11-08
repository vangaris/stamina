import { describe, expect, it } from 'vitest';
import type { WindowClientLike } from '../types.ts';
import { focusOrOpenWindow } from './focus-or-open-window.ts';

const ORIGIN = 'https://app.stamina.test';
const TARGET = `${ORIGIN}/today`;

function setup(windows: { url: string; navigateFails?: boolean }[]) {
  const calls = {
    queries: [] as unknown[],
    focused: [] as string[],
    navigated: [] as string[],
    opened: [] as string[],
  };
  const clients = {
    matchAll: async (query: unknown) => {
      calls.queries.push(query);
      return windows.map(({ url, navigateFails }): WindowClientLike => ({
        url,
        focus: async () => void calls.focused.push(url),
        navigate: async (to) => {
          if (navigateFails) throw new TypeError('uncontrolled');
          calls.navigated.push(to);
        },
      }));
    },
    openWindow: async (url: string) => void calls.opened.push(url),
  };
  return { clients, calls };
}

describe('focusOrOpenWindow', () => {
  it('opens a window when the app is not open, asking for uncontrolled windows too', async () => {
    const { clients, calls } = setup([]);

    await focusOrOpenWindow({ clients, origin: ORIGIN, target: TARGET });

    expect(calls.opened).toEqual([TARGET]);
    expect(calls.queries).toEqual([{ type: 'window', includeUncontrolled: true }]);
  });

  it('focuses an open window of the app and moves it to the target', async () => {
    const { clients, calls } = setup([{ url: `${ORIGIN}/meals` }]);

    await focusOrOpenWindow({ clients, origin: ORIGIN, target: TARGET });

    expect(calls.focused).toEqual([`${ORIGIN}/meals`]);
    expect(calls.navigated).toEqual([TARGET]);
    expect(calls.opened).toEqual([]);
  });

  it('leaves a window that refuses to navigate where it is, still focused', async () => {
    const { clients, calls } = setup([{ url: `${ORIGIN}/meals`, navigateFails: true }]);

    await focusOrOpenWindow({ clients, origin: ORIGIN, target: TARGET });

    expect(calls.focused).toEqual([`${ORIGIN}/meals`]);
    expect(calls.opened).toEqual([]);
  });

  it('never reuses a window of another origin', async () => {
    const { clients, calls } = setup([{ url: 'https://elsewhere.test/today' }]);

    await focusOrOpenWindow({ clients, origin: ORIGIN, target: TARGET });

    expect(calls.focused).toEqual([]);
    expect(calls.opened).toEqual([TARGET]);
  });
});
