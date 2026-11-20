import { describe, expect, it } from 'vitest';
import { FAKE_EXERCISE_LIBRARY } from '../config.ts';
import { createServices } from '../create-services.ts';
import { ServicesMode } from '../enums/services-mode.ts';
import {
  AppErrorCode,
  exportData,
  getExerciseDislikes,
  getExerciseLikes,
  saveExerciseDislikes,
  saveExerciseLikes,
} from '../index.ts';
import { signedUp } from '../testing/signed-up.ts';

async function setup() {
  const network = { online: true };
  const base = createServices({ mode: ServicesMode.Test });
  const ready = await signedUp(undefined, {
    api: base.api,
    auth: base.auth,
    network: { isOnline: () => network.online },
  });
  return { ...ready, network };
}

const [first, second] = FAKE_EXERCISE_LIBRARY;

describe('Exercises I like through the mediator', () => {
  it('starts empty, replaces the list and reads it back sorted, in the export too', async () => {
    const { mediator } = await setup();
    expect(await mediator.send(getExerciseLikes())).toEqual({ exerciseIds: [] });

    const saved = await mediator.send(saveExerciseLikes({ exerciseIds: [second!.id, first!.id] }));

    const sorted = [first!.id, second!.id].sort();
    expect(saved).toEqual({ exerciseIds: sorted });
    expect(await mediator.send(getExerciseLikes())).toEqual({ exerciseIds: sorted });
    expect((await mediator.send(exportData())).exerciseLikes).toEqual(sorted);
    expect(await mediator.send(saveExerciseLikes({ exerciseIds: [] }))).toEqual({
      exerciseIds: [],
    });
  });

  it('removes a liked exercise from the dislikes, and the other way round', async () => {
    const { mediator } = await setup();
    await mediator.send(saveExerciseDislikes({ exerciseIds: [first!.id, second!.id] }));

    await mediator.send(saveExerciseLikes({ exerciseIds: [first!.id] }));
    expect(await mediator.send(getExerciseDislikes())).toEqual({ exerciseIds: [second!.id] });

    await mediator.send(saveExerciseDislikes({ exerciseIds: [first!.id, second!.id] }));
    expect(await mediator.send(getExerciseLikes())).toEqual({ exerciseIds: [] });
  });

  it('refuses an unknown id, a repeat and a list over the limit, and is online only', async () => {
    const { mediator, network } = await setup();

    await expect(
      mediator.send(saveExerciseLikes({ exerciseIds: ['not-in-the-library'] })),
    ).rejects.toBeDefined();
    for (const exerciseIds of [
      [first!.id, first!.id],
      Array.from({ length: 31 }, (_, i) => `exercise-${i}`),
    ]) {
      await expect(mediator.send(saveExerciseLikes({ exerciseIds }))).rejects.toMatchObject({
        code: AppErrorCode.ValidationFailed,
      });
    }

    network.online = false;
    await expect(
      mediator.send(saveExerciseLikes({ exerciseIds: [first!.id] })),
    ).rejects.toMatchObject({ code: AppErrorCode.Offline });
  });
});
