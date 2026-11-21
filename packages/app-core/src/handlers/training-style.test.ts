import { TrainingStyle } from '@stamina/domain';
import { describe, expect, it } from 'vitest';
import { createServices } from '../create-services.ts';
import { ServicesMode } from '../enums/services-mode.ts';
import { AppErrorCode, exportData, getTrainingStyle, saveTrainingStyle } from '../index.ts';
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

describe('Training style through the mediator', () => {
  it('starts as none, is set, cleared and exported', async () => {
    const { mediator } = await setup();
    expect(await mediator.send(getTrainingStyle())).toEqual({ style: null });

    const saved = await mediator.send(saveTrainingStyle({ style: TrainingStyle.Hyrox }));

    expect(saved).toEqual({ style: TrainingStyle.Hyrox });
    expect(await mediator.send(getTrainingStyle())).toEqual({ style: TrainingStyle.Hyrox });
    expect((await mediator.send(exportData())).trainingStyle).toBe(TrainingStyle.Hyrox);
    expect(await mediator.send(saveTrainingStyle({ style: null }))).toEqual({ style: null });
  });

  it('refuses an unknown style and is online only', async () => {
    const { mediator, network } = await setup();

    await expect(
      mediator.send(saveTrainingStyle({ style: 'yoga' as TrainingStyle })),
    ).rejects.toMatchObject({ code: AppErrorCode.ValidationFailed });
    network.online = false;
    await expect(
      mediator.send(saveTrainingStyle({ style: TrainingStyle.CrossFit })),
    ).rejects.toMatchObject({ code: AppErrorCode.Offline });
  });
});
