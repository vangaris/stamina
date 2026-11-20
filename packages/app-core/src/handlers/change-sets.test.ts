import { ChangeSetRejection, CorrectCheckinRejection, RecordStatus } from '@stamina/contracts';
import { ChangeScope, AdaptationRule } from '@stamina/domain';
import { newId } from '@stamina/ids';
import { describe, expect, it } from 'vitest';
import { AppErrorCode } from '../enums/app-error-code.ts';
import {
  acceptAdaptation,
  correctCheckin,
  createProgram,
  getChangeSets,
  undoChangeSet,
} from '../index.ts';
import { createFakeApiClient } from '../services/create-fake-api-client.ts';
import { createFakeAuthService } from '../services/create-fake-auth-service.ts';
import { buildAdaptation } from '../testing/build-adaptation.ts';
import { readyToTrain } from '../testing/ready-to-train.ts';

/** A person with a fake week and a pending suggestion that lightens its first Session. */
async function setup() {
  const network = { online: true };
  const auth = createFakeAuthService();
  const server = createFakeApiClient(() => auth.getToken());
  const ready = await readyToTrain(undefined, [], {
    api: server,
    auth,
    network: { isOnline: () => network.online },
  });
  const created = await ready.mediator.send(createProgram());
  if (created.status !== RecordStatus.Saved) throw new Error('expected a saved program');
  const [first] = created.program.sessions;
  if (!first) throw new Error('expected a Session');
  const adaptation = buildAdaptation(first);
  await server.seedAdaptation(adaptation);
  return { ...ready, network, server, program: created.program, first, adaptation };
}

/** The accepted suggestion's Change set id, failing when the accept made none. */
async function accepted(fixture: Awaited<ReturnType<typeof setup>>) {
  const result = await fixture.mediator.send(acceptAdaptation(fixture.adaptation));
  if (result === undefined || !('status' in result) || result.status !== RecordStatus.Saved) {
    throw new Error('expected a saved accept');
  }
  if (result.changeSetId === null) throw new Error('expected a Change set');
  return result.changeSetId;
}

describe('Change sets through the mediator', () => {
  it('lists the accepted change with what raised it and how far it reached', async () => {
    const fixture = await setup();
    const id = await accepted(fixture);

    const [listed, ...others] = await fixture.mediator.send(getChangeSets());

    expect(others).toEqual([]);
    expect(listed).toMatchObject({
      id,
      trigger: AdaptationRule.PoorCheckin,
      scope: ChangeScope.Day,
      undone: false,
    });
  });

  it('has none before anything is accepted', async () => {
    const { mediator } = await setup();
    expect(await mediator.send(getChangeSets())).toEqual([]);
  });

  describe('undoing', () => {
    it('puts the week back as it was and caches the restored Program', async () => {
      const fixture = await setup();
      const id = await accepted(fixture);
      const lightened = (await fixture.server.getProgram())!;
      expect(lightened.sessions[0]!.revision).toBeGreaterThan(fixture.first.revision);

      const result = await fixture.mediator.send(undoChangeSet(id));

      expect(result).toMatchObject({ status: RecordStatus.Saved, recorded: true });
      const restored = (await fixture.server.getProgram())!;
      expect(restored.sessions.map(({ id: sessionId }) => sessionId)).toEqual(
        fixture.program.sessions.map(({ id: sessionId }) => sessionId),
      );
      expect(await fixture.services.planCache.readProgram()).toEqual(restored);
      expect((await fixture.mediator.send(getChangeSets()))[0]).toMatchObject({ undone: true });
    });

    it('ignores a second Undo', async () => {
      const fixture = await setup();
      const id = await accepted(fixture);
      await fixture.mediator.send(undoChangeSet(id));

      const again = await fixture.mediator.send(undoChangeSet(id));

      expect(again).toMatchObject({ status: RecordStatus.Saved, recorded: false });
    });

    it('is refused once a Session of the week has logged sets', async () => {
      const fixture = await setup();
      const id = await accepted(fixture);
      const session = (await fixture.server.getSession(fixture.first.id))!;
      const exercise = session.exercises[0]!;
      await fixture.server.logSet(session.id, {
        id: newId(),
        exerciseId: exercise.exerciseId,
        setNumber: 1,
        weightKg: 40,
        reps: 8,
        rpe: 7,
      });

      const result = await fixture.mediator.send(undoChangeSet(id));

      expect(result).toMatchObject({
        status: RecordStatus.Rejected,
        reason: ChangeSetRejection.SessionStarted,
      });
    });

    it('needs the server: it rejects Offline, and so does the list', async () => {
      const fixture = await setup();
      const id = await accepted(fixture);
      fixture.network.online = false;

      await expect(fixture.mediator.send(undoChangeSet(id))).rejects.toMatchObject({
        code: AppErrorCode.Offline,
      });
      await expect(fixture.mediator.send(getChangeSets())).rejects.toMatchObject({
        code: AppErrorCode.Offline,
      });
    });

    it('rejects an id that is not a UUID before it reaches the server', async () => {
      const { mediator } = await setup();
      await expect(mediator.send(undoChangeSet('nope'))).rejects.toBeDefined();
    });
  });
});

describe('correcting a Check-in through the mediator', () => {
  const today = () => new Date().toISOString().slice(0, 10);
  const entry = (overrides: Partial<{ sleep: number; date: string; id: string }> = {}) => ({
    id: overrides.id ?? newId(),
    date: overrides.date ?? today(),
    sleep: overrides.sleep ?? 4,
    soreness: 3,
    energy: 3,
  });

  it('is refused when the day has no Check-in', async () => {
    const { mediator } = await setup();

    const result = await mediator.send(correctCheckin(entry()));

    expect(result).toEqual({
      status: RecordStatus.Rejected,
      reason: CorrectCheckinRejection.NoCheckin,
    });
  });

  it('stores the newer Check-in as the one that counts and caches it', async () => {
    const { mediator, server, services } = await setup();
    await server.submitCheckin(entry({ sleep: 1 }));
    const corrected = entry({ sleep: 5 });

    const result = await mediator.send(correctCheckin(corrected));

    expect(result).toMatchObject({ status: RecordStatus.Saved, recorded: true });
    expect(await server.getLatestCheckin()).toMatchObject({ id: corrected.id, sleep: 5 });
    expect(await services.planCache.readLatestCheckin()).toMatchObject({ id: corrected.id });
  });

  it('ignores a replay, refuses a day too far back, and needs the server', async () => {
    const { mediator, server, network } = await setup();
    await server.submitCheckin(entry({ sleep: 1 }));
    const corrected = entry({ sleep: 5 });
    await mediator.send(correctCheckin(corrected));

    expect(await mediator.send(correctCheckin(corrected))).toMatchObject({ recorded: false });
    expect(await mediator.send(correctCheckin(entry({ date: '2020-01-01' })))).toMatchObject({
      status: RecordStatus.Rejected,
      reason: CorrectCheckinRejection.TooOld,
    });
    network.online = false;
    await expect(mediator.send(correctCheckin(entry()))).rejects.toMatchObject({
      code: AppErrorCode.Offline,
    });
  });
});
