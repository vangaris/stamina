import {
  AppError,
  AppErrorCode,
  RequestType,
  type Mediator,
  type Request,
} from '@stamina/app-core';
import { Equipment } from '@stamina/domain';
import { describe, expect, it, vi } from 'vitest';
import { RoutePath } from '../../../enums/route-path.ts';
import { EquipmentMessageKey } from '../enums/equipment-message-key.ts';
import { EquipmentStatus } from '../enums/equipment-status.ts';
import { useEquipment } from './useEquipment.ts';

function setup(saved: Equipment[] = []) {
  const state = {
    saved,
    readError: undefined as Error | undefined,
    saveError: undefined as Error | undefined,
  };
  const sent: Request[] = [];
  const mediator = {
    send: async (request: Request) => {
      sent.push(request);
      switch (request.type) {
        case RequestType.GetEquipment:
          if (state.readError) throw state.readError;
          return { equipment: state.saved };
        case RequestType.SaveEquipment:
          if (state.saveError) throw state.saveError;
          state.saved = [
            ...(request as unknown as { choice: { equipment: Equipment[] } }).choice.equipment,
          ].sort();
          return { equipment: state.saved };
        default:
          throw new Error(`unexpected ${request.type}`);
      }
    },
  } as Mediator;
  const onNavigate = vi.fn();
  return { flow: useEquipment({ onNavigate, mediator }), state, sent, onNavigate };
}

describe('useEquipment', () => {
  it('shows what is saved, or nothing', async () => {
    const { flow } = setup([Equipment.Barbell]);
    await flow.load();

    expect(flow.status.value).toBe(EquipmentStatus.Ready);
    expect(flow.selected.value).toEqual([Equipment.Barbell]);

    const none = setup();
    await none.flow.load();
    expect(none.flow.selected.value).toEqual([]);
  });

  it('ticks and unticks, and saves the whole list', async () => {
    const { flow, state } = setup();
    await flow.load();

    flow.toggle(Equipment.Dumbbell);
    flow.toggle(Equipment.Bench);
    flow.toggle(Equipment.Dumbbell);
    await flow.save();

    expect(state.saved).toEqual([Equipment.Bench]);
    expect(flow.status.value).toBe(EquipmentStatus.Saved);
    flow.toggle(Equipment.Box);
    expect(flow.status.value).toBe(EquipmentStatus.Ready);
  });

  it('says it could not load, and tries again', async () => {
    const { flow, state } = setup();
    state.readError = new Error('boom');
    await flow.load();
    expect(flow.status.value).toBe(EquipmentStatus.LoadFailed);

    state.readError = undefined;
    await flow.load();
    expect(flow.status.value).toBe(EquipmentStatus.Ready);
  });

  it('names an offline save and any other failure', async () => {
    const { flow, state } = setup();
    await flow.load();
    flow.toggle(Equipment.Kettlebell);

    state.saveError = new AppError(AppErrorCode.Offline);
    await flow.save();
    expect(flow.messageKey.value).toBe(EquipmentMessageKey.Offline);
    expect(flow.status.value).toBe(EquipmentStatus.SaveFailed);

    state.saveError = new Error('boom');
    await flow.save();
    expect(flow.messageKey.value).toBe(EquipmentMessageKey.Failed);
  });

  it('sends a signed-out person to the start', async () => {
    const { flow, state, onNavigate } = setup();
    state.readError = new AppError(AppErrorCode.Unauthorized);

    await flow.load();

    expect(onNavigate).toHaveBeenCalledWith(RoutePath.Start);
  });
});
