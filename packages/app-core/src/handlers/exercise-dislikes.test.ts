import { describe, expect, it } from 'vitest';
import { FAKE_EXERCISE_LIBRARY } from '../config.ts';
import { createServices } from '../create-services.ts';
import { ServicesMode } from '../enums/services-mode.ts';
import {
  AppErrorCode,
  exportData,
  getExerciseDislikes,
  listExercises,
  saveExerciseDislikes,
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

describe('Exercises I avoid through the mediator', () => {
  it('lists the library with its names, for a picker', async () => {
    const { mediator } = await setup();

    const exercises = await mediator.send(listExercises());

    expect(exercises.length).toBeGreaterThan(2);
    expect(exercises[0]).toEqual({ id: first!.id, name: first!.name });
  });

  it('starts empty, replaces the list and reads it back sorted, in the export too', async () => {
    const { mediator } = await setup();
    expect(await mediator.send(getExerciseDislikes())).toEqual({ exerciseIds: [] });

    const saved = await mediator.send(
      saveExerciseDislikes({ exerciseIds: [second!.id, first!.id] }),
    );

    const sorted = [first!.id, second!.id].sort();
    expect(saved).toEqual({ exerciseIds: sorted });
    expect(await mediator.send(getExerciseDislikes())).toEqual({ exerciseIds: sorted });
    expect((await mediator.send(exportData())).exerciseDislikes).toEqual(sorted);
    expect(await mediator.send(saveExerciseDislikes({ exerciseIds: [] }))).toEqual({
      exerciseIds: [],
    });
  });

  it('refuses an unknown id, a repeat and a list over the limit, and is online only', async () => {
    const { mediator, network } = await setup();

    await expect(
      mediator.send(saveExerciseDislikes({ exerciseIds: ['not-in-the-library'] })),
    ).rejects.toBeDefined();
    for (const exerciseIds of [
      [first!.id, first!.id],
      Array.from({ length: 31 }, (_, i) => `exercise-${i}`),
    ]) {
      await expect(mediator.send(saveExerciseDislikes({ exerciseIds }))).rejects.toMatchObject({
        code: AppErrorCode.ValidationFailed,
      });
    }

    network.online = false;
    await expect(mediator.send(listExercises())).rejects.toMatchObject({
      code: AppErrorCode.Offline,
    });
    await expect(
      mediator.send(saveExerciseDislikes({ exerciseIds: [first!.id] })),
    ).rejects.toMatchObject({ code: AppErrorCode.Offline });
  });
});
