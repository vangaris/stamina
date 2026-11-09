import { ApiError, RecordStatus, type ApiClient } from '@stamina/contracts';
import { newId } from '@stamina/ids';
import {
  FEEDBACK_MESSAGE_MAX_LENGTH,
  INVITES_PER_ACTIVE_USER,
  MAX_NPS_SCORE,
  MIN_NPS_SCORE,
  WEEK4_PROMPT_FIRST_DAY,
  WEEK4_PROMPT_LAST_DAY,
} from '@stamina/domain';
import { describe, expect, it } from 'vitest';
import { QUEUED_RESULT } from '../config.ts';
import { createAppSync } from '../create-app-sync.ts';
import {
  AppErrorCode,
  answerWeek4,
  exportData,
  getFeedbackPrompt,
  getInvites,
  submitCheckin,
  submitFeedback,
} from '../index.ts';
import { createFakeApiClient } from '../services/create-fake-api-client.ts';
import { createFakeAuthService } from '../services/create-fake-auth-service.ts';
import { signedUp } from '../testing/signed-up.ts';

const MS_PER_DAY = 24 * 60 * 60 * 1000;
const today = () => new Date().toISOString().slice(0, 10);

/** A signed-up person on a fake server, with a switch for the network, a sync runner and a way to wrap the API. */
async function setup(wrapApi?: (api: ApiClient) => ApiClient) {
  const network = { online: true };
  const auth = createFakeAuthService();
  const server = createFakeApiClient(() => auth.getToken());
  const ready = await signedUp(undefined, {
    api: wrapApi ? wrapApi(server) : server,
    auth,
    network: { isOnline: () => network.online },
  });
  const sync = createAppSync({ services: ready.services, stores: ready.stores });
  /** Puts the person on day `day` of their weeks today. */
  const onDay = (day: number) =>
    server.seedProfileCreatedAt(new Date(Date.now() - (day - 1) * MS_PER_DAY));
  return { ...ready, network, sync, server, onDay };
}

const note = (message = 'The timer is easy to miss.') => ({ id: newId(), message });
const answer = (overrides = {}) => ({ id: newId(), wouldPay: true, nps: 9, ...overrides });

describe('the feedback button through the mediator', () => {
  it('sends the note and the server keeps it', async () => {
    const { mediator, server, services } = await setup();
    const entry = note();

    const result = await mediator.send(submitFeedback(entry));

    expect(result).toEqual({ status: RecordStatus.Saved, recorded: true });
    expect((await server.exportData()).feedback).toMatchObject([
      { id: entry.id, message: entry.message },
    ]);
    expect(await services.offlineQueue.pending()).toEqual([]);
  });

  it('answers a repeat of the same id with recorded false', async () => {
    const { mediator, server } = await setup();
    const entry = note();
    await mediator.send(submitFeedback(entry));

    expect(await mediator.send(submitFeedback(entry))).toMatchObject({ recorded: false });
    expect((await server.exportData()).feedback).toHaveLength(1);
  });

  it('refuses an empty, blank or too long message before anything is sent or queued', async () => {
    const { mediator, network, services, server } = await setup();

    for (const online of [true, false]) {
      network.online = online;
      for (const message of ['', '   ', 'x'.repeat(FEEDBACK_MESSAGE_MAX_LENGTH + 1)]) {
        await expect(mediator.send(submitFeedback(note(message)))).rejects.toMatchObject({
          code: AppErrorCode.ValidationFailed,
        });
      }
    }

    expect(await services.offlineQueue.pending()).toEqual([]);
    expect((await server.exportData()).feedback).toEqual([]);
  });

  it('queues the note offline and a sync delivers it once', async () => {
    let calls = 0;
    const { mediator, network, sync, server, services } = await setup((api) => ({
      ...api,
      submitFeedback: (feedback) => {
        calls += 1;
        return api.submitFeedback(feedback);
      },
    }));
    network.online = false;
    const entry = note();

    expect(await mediator.send(submitFeedback(entry))).toBe(QUEUED_RESULT);
    expect(await services.offlineQueue.pending()).toHaveLength(1);
    network.online = true;

    expect(await sync()).toEqual({ replayed: 1, remaining: 0 });
    expect(await sync()).toEqual({ replayed: 0, remaining: 0 });
    expect(calls).toBe(1);
    expect((await server.exportData()).feedback.map(({ id }) => id)).toEqual([entry.id]);
  });

  it('queues the note when the send cannot reach the server', async () => {
    let calls = 0;
    const { mediator, services, sync } = await setup((api) => ({
      ...api,
      submitFeedback: async (feedback) => {
        calls += 1;
        if (calls === 1) throw new TypeError('Failed to fetch');
        return api.submitFeedback(feedback);
      },
    }));

    expect(await mediator.send(submitFeedback(note()))).toBe(QUEUED_RESULT);
    expect(await services.offlineQueue.pending()).toHaveLength(1);
    expect(await sync()).toEqual({ replayed: 1, remaining: 0 });
  });

  it('does not queue a note the server refuses for good', async () => {
    const { mediator, services } = await setup((api) => ({
      ...api,
      submitFeedback: async () => {
        throw new ApiError(400);
      },
    }));

    await expect(mediator.send(submitFeedback(note()))).rejects.toBeDefined();

    expect(await services.offlineQueue.pending()).toEqual([]);
  });

  it('is part of the data export', async () => {
    const { mediator } = await setup();
    const entry = note();
    await mediator.send(submitFeedback(entry));

    const { feedback } = await mediator.send(exportData());

    expect(feedback).toMatchObject([{ id: entry.id, message: entry.message }]);
  });
});

describe('the week-4 prompt through the mediator', () => {
  it('is not due on the first days', async () => {
    const { mediator, onDay } = await setup();
    await onDay(1);

    expect(await mediator.send(getFeedbackPrompt())).toEqual({ due: false });
  });

  it('is due on days 22 to 28 and not the days around them', async () => {
    const { mediator, onDay } = await setup();

    const due = [];
    for (const day of [
      WEEK4_PROMPT_FIRST_DAY - 1,
      WEEK4_PROMPT_FIRST_DAY,
      WEEK4_PROMPT_LAST_DAY,
      WEEK4_PROMPT_LAST_DAY + 1,
    ]) {
      await onDay(day);
      due.push((await mediator.send(getFeedbackPrompt())).due);
    }

    expect(due).toEqual([false, true, true, false]);
  });

  it('records the answer once and is never due again', async () => {
    const { mediator, onDay, server } = await setup();
    await onDay(WEEK4_PROMPT_FIRST_DAY);
    const entry = answer({ wouldPay: false, nps: MIN_NPS_SCORE, message: 'Maybe later.' });

    expect(await mediator.send(answerWeek4(entry))).toEqual({
      status: RecordStatus.Saved,
      recorded: true,
    });

    expect(await mediator.send(getFeedbackPrompt())).toEqual({ due: false });
    expect((await server.exportData()).feedback).toMatchObject([
      { id: entry.id, wouldPay: false, nps: MIN_NPS_SCORE, message: 'Maybe later.' },
    ]);
  });

  it('keeps asking until it is answered', async () => {
    const { mediator, onDay } = await setup();
    await onDay(WEEK4_PROMPT_FIRST_DAY);

    expect((await mediator.send(getFeedbackPrompt())).due).toBe(true);
    expect((await mediator.send(getFeedbackPrompt())).due).toBe(true);
  });

  it('counts an answer already on the server (another device) as answered', async () => {
    const { mediator, onDay } = await setup();
    await onDay(WEEK4_PROMPT_FIRST_DAY);
    await mediator.send(answerWeek4(answer()));

    expect(await mediator.send(answerWeek4(answer({ nps: 2 })))).toEqual({
      status: RecordStatus.Saved,
      recorded: false,
    });
  });

  it('refuses an answer outside days 22 to 28 and records nothing', async () => {
    const { mediator, onDay, server } = await setup();
    await onDay(WEEK4_PROMPT_LAST_DAY + 1);

    await expect(mediator.send(answerWeek4(answer()))).rejects.toBeDefined();

    expect((await server.exportData()).feedback).toEqual([]);
  });

  it('refuses a score outside 0 to 10, or a blank note, before anything is sent', async () => {
    const { mediator, onDay, server } = await setup();
    await onDay(WEEK4_PROMPT_FIRST_DAY);

    for (const bad of [
      { nps: MIN_NPS_SCORE - 1 },
      { nps: MAX_NPS_SCORE + 1 },
      { nps: 4.5 },
      { message: '  ' },
    ]) {
      await expect(mediator.send(answerWeek4(answer(bad)))).rejects.toMatchObject({
        code: AppErrorCode.ValidationFailed,
      });
    }

    expect((await server.exportData()).feedback).toEqual([]);
  });

  it('is not due without signal, and an answer needs signal', async () => {
    const { mediator, network, onDay, server, services } = await setup();
    await onDay(WEEK4_PROMPT_FIRST_DAY);
    network.online = false;

    expect(await mediator.send(getFeedbackPrompt())).toEqual({ due: false });
    await expect(mediator.send(answerWeek4(answer()))).rejects.toMatchObject({
      code: AppErrorCode.Offline,
    });
    expect(await services.offlineQueue.pending()).toEqual([]);
    network.online = true;
    expect((await server.exportData()).feedback).toEqual([]);
    expect((await mediator.send(getFeedbackPrompt())).due).toBe(true);
  });

  it('is not due when the request cannot reach the server', async () => {
    const { mediator, onDay } = await setup((api) => ({
      ...api,
      getFeedbackPrompt: async () => {
        throw new TypeError('Failed to fetch');
      },
    }));
    await onDay(WEEK4_PROMPT_FIRST_DAY);

    expect(await mediator.send(getFeedbackPrompt())).toEqual({ due: false });
  });

  it('still fails for a server error', async () => {
    const { mediator } = await setup((api) => ({
      ...api,
      getFeedbackPrompt: async () => {
        throw new ApiError(500);
      },
    }));

    await expect(mediator.send(getFeedbackPrompt())).rejects.toBeDefined();
  });
});

describe('the invite codes through the mediator', () => {
  const checkin = () => ({ id: newId(), date: today(), sleep: 4, soreness: 2, energy: 3 });

  it('is not eligible before the person has done anything, with no codes', async () => {
    const { mediator } = await setup();

    expect(await mediator.send(getInvites())).toEqual({ eligible: false });
  });

  it('gives an active person the cap in codes, the same on every read', async () => {
    const { mediator } = await setup();
    await mediator.send(submitCheckin(checkin()));

    const first = await mediator.send(getInvites());
    const second = await mediator.send(getInvites());

    expect(first.eligible && first.invites).toHaveLength(INVITES_PER_ACTIVE_USER);
    expect(first.eligible && first.invites.every(({ redeemed }) => !redeemed)).toBe(true);
    expect(second).toEqual(first);
  });

  it('needs signal: offline it rejects and issues nothing', async () => {
    const { mediator, network } = await setup();
    await mediator.send(submitCheckin(checkin()));
    network.online = false;

    await expect(mediator.send(getInvites())).rejects.toMatchObject({
      code: AppErrorCode.Offline,
    });
  });

  it('is part of the data export, never saying who used a code', async () => {
    const { mediator } = await setup();
    await mediator.send(submitCheckin(checkin()));
    const answered = await mediator.send(getInvites());

    const { invitesIssued } = await mediator.send(exportData());

    expect(invitesIssued.map(({ code }) => code)).toEqual(
      answered.eligible ? answered.invites.map(({ code }) => code) : [],
    );
    expect(invitesIssued.every(({ redeemed }) => !redeemed)).toBe(true);
  });
});
