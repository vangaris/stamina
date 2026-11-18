import {
  AppError,
  AppErrorCode,
  RequestType,
  type Mediator,
  type Request,
} from '@stamina/app-core';
import { describe, expect, it } from 'vitest';
import type { PendingPicksStore } from '../types.ts';
import { flushPendingPicks } from './flush-pending-picks.ts';

function setup(held: string[], fail?: Error) {
  const sent: Request[] = [];
  const mediator = {
    send: async (request: Request) => {
      sent.push(request);
      if (fail) throw fail;
      return { exerciseIds: held };
    },
  } as Mediator;
  let current = held;
  const store: PendingPicksStore = {
    read: () => current,
    save: (ids) => void (current = [...ids]),
    clear: () => void (current = []),
  };
  return { mediator, store, sent, held: () => current };
}

describe('flushPendingPicks', () => {
  it('sends nothing when nothing is held', async () => {
    const { mediator, store, sent } = setup([]);
    expect(await flushPendingPicks(mediator, store)).toBe(true);
    expect(sent).toEqual([]);
  });

  it('saves what is held and forgets it', async () => {
    const { mediator, store, sent, held } = setup(['push-up']);

    expect(await flushPendingPicks(mediator, store)).toBe(true);

    expect(sent).toMatchObject([
      { type: RequestType.SaveExerciseDislikes, dislikes: { exerciseIds: ['push-up'] } },
    ]);
    expect(held()).toEqual([]);
  });

  it('keeps the picks for another try when the save fails, without throwing', async () => {
    const { mediator, store, held } = setup(['push-up'], new AppError(AppErrorCode.Offline));

    expect(await flushPendingPicks(mediator, store)).toBe(false);

    expect(held()).toEqual(['push-up']);
  });
});
