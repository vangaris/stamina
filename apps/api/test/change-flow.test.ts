import {
  AdaptationSubpath,
  HttpMethod,
  HttpStatus,
  RecordStatus,
  acceptAdaptationResultSchema,
  adaptationPath,
  changeOptionsSchema,
  typedIdeaResultSchema,
} from '@stamina/contracts';
import {
  AdaptationChangeKind,
  AdaptationRule,
  ChangeScope,
  IdeaOutcome,
  LaunchSport,
  SessionFocus,
} from '@stamina/domain';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { EXERCISE_DATA_DIR } from '../src/exercises/node.ts';
import {
  adaptationOf,
  postAccept,
  postHardActivity,
  sessionRowsOf,
} from './support/adaptation-fixtures.ts';
import {
  PROGRAM_NOW,
  approveSport,
  padelPersona,
  programUser,
} from './support/program-fixtures.ts';
import type { FixtureUser, TestApi } from './support/safety-fixtures.ts';
import { createScratchDatabase, type ScratchDatabase } from './support/scratch-database.ts';
import { sessionsOf } from './support/session-fixtures.ts';
import { startTestApi } from './support/test-api.ts';

const SAT = '2026-11-07';
const noon = (day: string, hour = 12) =>
  new Date(`${day}T${String(hour).padStart(2, '0')}:00:00.000Z`);

describe('the Change flow', () => {
  let api: TestApi;
  let scratch: ScratchDatabase;
  let clock = PROGRAM_NOW;
  const logLines: string[] = [];

  beforeAll(async () => {
    scratch = await createScratchDatabase(EXERCISE_DATA_DIR);
    api = await startTestApi({
      databaseUrl: scratch.url,
      now: () => clock,
      log: (line) => logLines.push(line),
    });
    await approveSport(api, LaunchSport.Padel, (profile) => ({
      ...profile,
      recoveryWindowHours: { lower: 48, upper: 24 },
    }));
  });
  afterAll(async () => {
    await api.close();
    await scratch.drop();
  });

  /** A padel player who logged a hard match on Saturday, before Saturday's lower Session. */
  const afterMatch = async () => {
    clock = PROGRAM_NOW;
    const user = await programUser(api, { submission: padelPersona() });
    await sessionsOf(user);
    clock = noon(SAT, 11);
    await postHardActivity(user, SAT);
    clock = noon(SAT);
    return { user, suggestion: await adaptationOf(user, AdaptationRule.UnplannedActivity) };
  };
  const options = async (user: FixtureUser, id: string) => {
    const response = await user.call(HttpMethod.Get, adaptationPath(id, AdaptationSubpath.Options));
    expect(response.status).toBe(HttpStatus.Ok);
    return changeOptionsSchema.parse(await response.json()).options;
  };
  const idea = async (user: FixtureUser, id: string, text: unknown) => {
    const response = await user.call(HttpMethod.Post, adaptationPath(id, AdaptationSubpath.Idea), {
      text,
    });
    return { status: response.status, body: await response.json() };
  };
  const accept = async (
    user: FixtureUser,
    suggestion: Parameters<typeof postAccept>[1],
    optionId: string,
  ) => {
    const response = await user.call(
      HttpMethod.Post,
      adaptationPath(suggestion.id, AdaptationSubpath.Accept),
      { basis: suggestion.basis, optionId },
    );
    return {
      status: response.status,
      result: acceptAdaptationResultSchema.parse(await response.json()),
    };
  };

  it('offers the Options the rules accept for a padel Activity, grouped by how far they reach', async () => {
    const { user, suggestion } = await afterMatch();

    const offered = await options(user, suggestion.id);

    expect(offered.map(({ id }) => id)).toEqual(expect.arrayContaining(['recovery', 'drop-set']));
    for (const option of offered) {
      expect([ChangeScope.Day, ChangeScope.Week]).toContain(option.scope);
    }
    expect(offered.every(({ change }) => change.kind !== AdaptationChangeKind.RepeatWeek)).toBe(
      true,
    );
  });

  it('maps a typed idea to a confirmed Option, or to pick one, and never stores the text', async () => {
    const { user, suggestion } = await afterMatch();

    const lighter = await idea(user, suggestion.id, 'make it a lot lighter please');
    expect(lighter.status).toBe(HttpStatus.Ok);
    expect(typedIdeaResultSchema.parse(lighter.body)).toEqual({
      outcome: IdeaOutcome.Option,
      optionId: 'recovery',
    });
    expect((await idea(user, suggestion.id, 'keep it as planned')).body).toEqual({
      outcome: IdeaOutcome.Keep,
    });
    expect((await idea(user, suggestion.id, 'surprise me')).body).toEqual({
      outcome: IdeaOutcome.PickOne,
    });
    // Reading an idea changes nothing and leaves no trace of the words.
    expect(
      (await sessionRowsOf(api, user.userId)).every(({ supersedesId }) => supersedesId === null),
    ).toBe(true);
    expect(logLines.some((line) => line.includes('please'))).toBe(false);
  });

  it('answers pain, injury or illness wording with the safe reply, never an Option', async () => {
    const { user, suggestion } = await afterMatch();

    for (const text of ['my knee hurts so make it lighter', 'έχω πόνο στην πλάτη', 'I feel sick']) {
      const { status, body } = await idea(user, suggestion.id, text);
      expect(status).toBe(HttpStatus.Ok);
      expect(body).toEqual({ outcome: IdeaOutcome.Safe });
    }
  });

  it('refuses a body that does not fit and a suggestion that is not the person’s', async () => {
    const { user, suggestion } = await afterMatch();
    const other = await programUser(api, { submission: padelPersona() });

    for (const text of ['', '   ', 'x'.repeat(201), 5, undefined]) {
      expect((await idea(user, suggestion.id, text)).status).toBe(HttpStatus.BadRequest);
    }
    expect((await idea(other, suggestion.id, 'lighter')).status).toBe(HttpStatus.NotFound);
    expect(
      (await other.call(HttpMethod.Get, adaptationPath(suggestion.id, AdaptationSubpath.Options)))
        .status,
    ).toBe(HttpStatus.NotFound);
  });

  it('accepts the Option the person chose instead of the suggestion’s own change', async () => {
    const { user, suggestion } = await afterMatch();
    const before = await sessionOfFocusRows(user);

    const { status, result } = await accept(user, suggestion, 'drop-set');

    expect(status).toBe(HttpStatus.Ok);
    expect(result.status).toBe(RecordStatus.Saved);
    const after = await sessionOfFocusRows(user);
    // A dropped set keeps the Session's focus; a Recovery swap would have changed it.
    expect(after.focus).toBe(before.focus);
    expect(after.focus).not.toBe(SessionFocus.Recovery);
    expect(after.revision).toBe(before.revision + 1);
  });

  it('refuses an Option the rules do not offer, and changes nothing', async () => {
    const { user, suggestion } = await afterMatch();

    const { status, result } = await accept(user, suggestion, 'move:2030-01-01');

    expect(status).toBe(HttpStatus.UnprocessableEntity);
    expect(result.status).toBe(RecordStatus.Rejected);
    expect(
      (await sessionRowsOf(api, user.userId)).every(({ supersedesId }) => supersedesId === null),
    ).toBe(true);
  });

  async function sessionOfFocusRows(user: FixtureUser) {
    const rows = await sessionRowsOf(api, user.userId);
    const saturday = rows.filter(({ date }) => date === SAT);
    return saturday.at(-1)!;
  }
});
