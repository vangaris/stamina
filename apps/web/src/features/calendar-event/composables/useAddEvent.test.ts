import {
  AppError,
  AppErrorCode,
  ProfileStatus,
  QUEUED_RESULT,
  RequestType,
  type Mediator,
  type Request,
} from '@stamina/app-core';
import { ActivityRejection, RecordStatus, SportKind, type Adaptation } from '@stamina/contracts';
import { EventKind, LaunchSport } from '@stamina/domain';
import { describe, expect, it, vi } from 'vitest';
import { RoutePath } from '../../../enums/route-path.ts';
import { makeAdaptation } from '../../adaptation/testing/make-adaptation.ts';
import { EventMessageKey } from '../enums/event-message-key.ts';
import { useAddEvent } from './useAddEvent.ts';

const NOW = new Date('2026-11-06T10:00:00.000Z');
const EVENT_ID = '30000000-0000-4000-8000-000000000001';
const PROFILE = { sport: { kind: SportKind.Launch, sport: LaunchSport.Kitesurfing } };

function setup(options: { suggestion?: Adaptation } = {}) {
  const state = {
    saveResult: undefined as unknown,
    saveError: undefined as Error | undefined,
    accepted: [] as Request[],
  };
  const sent: Request[] = [];
  const mediator = {
    send: async (request: Request) => {
      sent.push(request);
      switch (request.type) {
        case RequestType.GetProfile:
          return { status: ProfileStatus.Present, profile: PROFILE };
        case RequestType.AddEvent: {
          if (state.saveError) throw state.saveError;
          if (state.saveResult !== undefined) return state.saveResult;
          return {
            status: RecordStatus.Saved,
            recorded: true,
            activity: {},
            suggestionId: options.suggestion?.id ?? null,
          };
        }
        case RequestType.GetAdaptations:
          return options.suggestion ? [options.suggestion] : [];
        case RequestType.AcceptAdaptation:
        case RequestType.DeclineAdaptation:
          state.accepted.push(request);
          return {};
        default:
          throw new Error(`unexpected ${request.type}`);
      }
    },
  } as Mediator;
  const onNavigate = vi.fn();
  const onChanged = vi.fn();
  const flow = useAddEvent({
    onNavigate,
    onChanged,
    mediator,
    newId: () => EVENT_ID,
    now: () => NOW,
  });
  const added = () =>
    sent.find(({ type }) => type === RequestType.AddEvent) as unknown as {
      event: { id: string; kind: EventKind; sport: unknown; date: string; minutes: number };
    };
  return { flow, state, sent, onNavigate, onChanged, added };
}

describe('useAddEvent', () => {
  it('opens on a padel match today and sends it with its own sport, day and an id made here', async () => {
    const { flow, added, onChanged } = setup();
    await flow.openSheet();
    expect(flow.open.value).toBe(true);
    expect(flow.kind.value).toBe(EventKind.Padel);
    expect(flow.date.value).toBe('2026-11-06');

    flow.date.value = '2026-12-20';
    await flow.save();

    expect(added().event).toEqual({
      id: EVENT_ID,
      kind: EventKind.Padel,
      sport: { kind: SportKind.Launch, sport: LaunchSport.Padel },
      date: '2026-12-20',
      minutes: 90,
    });
    expect(flow.open.value).toBe(false);
    expect(onChanged).toHaveBeenCalled();
  });

  it('plays a competition in the person’s own sport and an "other" Event in the sport they type', async () => {
    const { flow, added } = setup();
    await flow.openSheet();
    flow.kind.value = EventKind.Competition;
    await flow.save();
    expect(added().event.sport).toEqual(PROFILE.sport);

    const other = setup();
    await other.flow.openSheet();
    other.flow.kind.value = EventKind.Other;
    await other.flow.save();
    expect(other.flow.messageKey.value).toBe(EventMessageKey.MissingSport);
    other.flow.otherName.value = 'Squash';
    await other.flow.save();
    expect(other.added().event.sport).toEqual({ kind: SportKind.Other, name: 'Squash' });
  });

  it('names a missing or out-of-range day without sending anything', async () => {
    const { flow, sent } = setup();
    await flow.openSheet();

    flow.date.value = '';
    await flow.save();
    expect(flow.messageKey.value).toBe(EventMessageKey.MissingDate);
    flow.date.value = '2028-01-01';
    await flow.save();
    expect(flow.messageKey.value).toBe(EventMessageKey.OutOfRange);
    expect(sent.some(({ type }) => type === RequestType.AddEvent)).toBe(false);
  });

  it('keeps the sheet open with the server’s reason, and keeps the id across a failed try', async () => {
    const { flow, state, sent } = setup();
    await flow.openSheet();

    state.saveResult = { status: RecordStatus.Rejected, reason: ActivityRejection.DateOutOfRange };
    await flow.save();
    expect(flow.messageKey.value).toBe(EventMessageKey.OutOfRange);
    expect(flow.open.value).toBe(true);

    state.saveResult = undefined;
    state.saveError = new Error('boom');
    await flow.save();
    expect(flow.messageKey.value).toBe(EventMessageKey.Failed);
    state.saveError = undefined;
    await flow.save();

    const ids = sent
      .filter(({ type }) => type === RequestType.AddEvent)
      .map((request) => (request as unknown as { event: { id: string } }).event.id);
    expect(new Set(ids)).toEqual(new Set([EVENT_ID]));
  });

  it('closes and says it is queued when there is no signal', async () => {
    const { flow, state } = setup();
    await flow.openSheet();
    state.saveResult = QUEUED_RESULT;

    await flow.save();

    expect(flow.queued.value).toBe(true);
    expect(flow.open.value).toBe(false);
  });

  it('opens the Change flow for the suggestion the Event raised, and accepts the Option chosen there', async () => {
    const suggestion = makeAdaptation();
    const { flow, state, onChanged } = setup({ suggestion });
    await flow.openSheet();
    await flow.save();

    expect(flow.choosing.value).toEqual(suggestion);
    expect(flow.choosingOpen.value).toBe(true);

    await flow.choose('recovery');

    expect(flow.choosingOpen.value).toBe(false);
    expect(state.accepted).toEqual([
      expect.objectContaining({ type: RequestType.AcceptAdaptation, optionId: 'recovery' }),
    ]);
    expect(onChanged).toHaveBeenCalledTimes(2);
  });

  it('declines the suggestion when the person keeps the plan', async () => {
    const suggestion = makeAdaptation();
    const { flow, state } = setup({ suggestion });
    await flow.openSheet();
    await flow.save();

    await flow.keep();

    expect(state.accepted).toEqual([
      expect.objectContaining({ type: RequestType.DeclineAdaptation, adaptationId: suggestion.id }),
    ]);
  });

  it('sends a signed-out person to the start', async () => {
    const { flow, state, onNavigate } = setup();
    await flow.openSheet();
    state.saveError = new AppError(AppErrorCode.Unauthorized);

    await flow.save();

    expect(onNavigate).toHaveBeenCalledWith(RoutePath.Start);
  });
});
