import {
  AdviceQuestion,
  AdviceStatus,
  AdviceTopicKind,
  AdviceUnavailableReason,
  ADVICE_ANSWER_MAX_LENGTH,
  ActivitySubpath,
  ApiPath,
  HttpMethod,
  RecordStatus,
  SportKind,
  activityPath,
  addEventResultSchema,
  adviceResultSchema,
  cancelEventPath,
  type AdviceRequest,
  type ProgramWeek,
} from '@stamina/contracts';
import { Allergen, EventKind, INGREDIENTS, LaunchSport, ScreeningQuestion } from '@stamina/domain';
import { Locale } from '@stamina/i18n';
import { eq } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { AiPurpose, LlmOutcome, unavailableAiProvider, type AiRequest } from '../src/ai/index.ts';
import { pseudonymizeUser } from '../src/ai/pseudonymize-user.ts';
import { ADVICE_PROMPT_DATA_MARKER, AdviceProblem } from '../src/advice/index.ts';
import { llmCall } from '../src/db/schema.ts';
import { ApiErrorCode } from '../src/enums/api-error-code.ts';
import { EXERCISE_DATA_DIR } from '../src/exercises/node.ts';
import { putSetup, setupOf } from './support/nutrition-fixtures.ts';
import {
  PROGRAM_NOW,
  approveSport,
  libraryById,
  padelPersona,
  postProgram,
  programUser,
  type ProgramUserOptions,
} from './support/program-fixtures.ts';
import { screeningSubmission, type FixtureUser, type TestApi } from './support/safety-fixtures.ts';
import { createScratchDatabase, type ScratchDatabase } from './support/scratch-database.ts';
import { startTestApi, type TestApiOptions } from './support/test-api.ts';
import { TEST_ENCRYPTION_KEY } from './support/test-encryption-key.ts';

const ANSWER = 'It gives you steady work around your sport, without rushing.';
const [CHICKEN, RICE] = [INGREDIENTS[0]!, INGREDIENTS[1]!];

interface PromptData {
  locale: string;
  topic: string;
  names: string[];
  related: string[];
}
const dataOf = (request: AiRequest<unknown>): PromptData =>
  JSON.parse(
    request.prompt.slice(
      request.prompt.indexOf(ADVICE_PROMPT_DATA_MARKER) + ADVICE_PROMPT_DATA_MARKER.length,
    ),
  );

describe('Advice', () => {
  let api: TestApi;
  let scratch: ScratchDatabase;
  let week: ProgramWeek;
  let player: FixtureUser;
  const cleanups: (() => Promise<void>)[] = [];

  beforeAll(async () => {
    scratch = await createScratchDatabase(EXERCISE_DATA_DIR);
    api = await startTestApi({ databaseUrl: scratch.url, now: () => PROGRAM_NOW });
    await approveSport(api, LaunchSport.Padel);
    player = await padelPlayer();
    const { result } = await postProgram(player);
    if (result.status !== RecordStatus.Saved) throw new Error('expected a Program');
    week = result.program;
  });
  afterAll(async () => {
    for (const cleanup of cleanups) await cleanup();
    await api.close();
    await scratch.drop();
  });

  const padelPlayer = (options: ProgramUserOptions = {}) =>
    programUser(api, { submission: padelPersona(), ...options });
  const ask = async (user: FixtureUser, body: unknown, target: TestApi = api) => {
    const response = await user.call(HttpMethod.Post, ApiPath.Advice, body);
    return { status: response.status, body: (await response.json()) as unknown, target };
  };
  const answer = (text = ANSWER) => ({ answer: text });
  const callsOf = async (user: FixtureUser) =>
    api.db
      .select()
      .from(llmCall)
      .where(eq(llmCall.userPseudonym, await pseudonymizeUser(TEST_ENCRYPTION_KEY, user.userId)))
      .orderBy(llmCall.at);
  const planRequest: AdviceRequest = {
    topic: { kind: AdviceTopicKind.Plan },
    question: AdviceQuestion.WhyPlan,
  };

  describe('what is asked', () => {
    it('answers a plan question with the text the model gave, and prompts with the topic only', async () => {
      const user = await padelPlayer();
      api.ai.queue(answer());

      const { status, body } = await ask(user, planRequest);

      expect(status).toBe(200);
      expect(adviceResultSchema.parse(body)).toEqual({ status: AdviceStatus.Ok, text: ANSWER });
      const request = api.ai.calls.at(-1)!;
      expect(request.purpose).toBe(AiPurpose.Advice);
      expect(dataOf(request)).toEqual({ locale: Locale.En, topic: 'plan', names: [], related: [] });
    });

    it('names the foods of a meal and of one food, and nothing else', async () => {
      const user = await padelPlayer();
      api.ai.queue(answer());
      api.ai.queue(answer());

      await ask(user, {
        topic: { kind: AdviceTopicKind.Meal, ingredientIds: [CHICKEN.id, RICE.id] },
        question: AdviceQuestion.SwapMeal,
      });
      await ask(user, {
        topic: { kind: AdviceTopicKind.Food, ingredientId: RICE.id },
        question: AdviceQuestion.SwapFood,
      });

      const [meal, food] = api.ai.calls.slice(-2).map(dataOf);
      expect(meal).toMatchObject({ topic: 'meal', names: [CHICKEN.names.en, RICE.names.en] });
      expect(food).toMatchObject({ topic: 'food', names: [RICE.names.en] });
    });

    it('names a Session by its focus and its exercises, and an exercise with its easier or harder variants', async () => {
      const user = await padelPlayer();
      const mine = await postProgram(user);
      if (mine.result.status !== RecordStatus.Saved) throw new Error('expected a Program');
      const [first] = mine.result.program.sessions;
      const library = await libraryById(user);
      const withVariants = [...library.values()].find(
        (exercise) => exercise.easierId !== null || exercise.harderId !== null,
      )!;
      api.ai.queue(answer());
      api.ai.queue(answer());

      await ask(user, {
        topic: { kind: AdviceTopicKind.Session, sessionId: first!.id },
        question: AdviceQuestion.WhySession,
      });
      await ask(user, {
        topic: { kind: AdviceTopicKind.Exercise, exerciseId: withVariants.id },
        question: AdviceQuestion.EasierOrHarder,
      });

      const [session, exercise] = api.ai.calls.slice(-2).map(dataOf);
      expect(session!.related).toEqual([first!.focus]);
      expect(session!.names).toEqual(first!.exercises.map(({ name }) => name.en));
      expect(exercise!.names).toEqual([withVariants.name.en]);
      expect(exercise!.related.length).toBeGreaterThan(0);
    });
  });

  describe('a day, a week and an Event', () => {
    const SAT = '2026-11-07';
    const eventBody = (date: string) => ({
      id: crypto.randomUUID(),
      kind: EventKind.Tournament,
      sport: { kind: SportKind.Launch, sport: LaunchSport.Padel },
      date,
      minutes: 120,
    });
    const addEventFor = async (user: FixtureUser, date: string) => {
      const body = eventBody(date);
      const response = await user.call(HttpMethod.Post, activityPath(ActivitySubpath.Events), body);
      expect(response.status).toBe(200);
      const saved = addEventResultSchema.parse(await response.json());
      if (saved.status !== RecordStatus.Saved) throw new Error('expected Saved');
      return { id: body.id, suggestionId: saved.suggestionId };
    };
    const planned = async (user: FixtureUser) => {
      const { result } = await postProgram(user);
      if (result.status !== RecordStatus.Saved) throw new Error('expected a Program');
      return result.program;
    };
    const askAbout = (user: FixtureUser, topic: AdviceRequest['topic'], question: AdviceQuestion) =>
      ask(user, { topic, question });
    const sentData = () => dataOf(api.ai.calls.at(-1)!);

    it('describes a day by its Session, and a rest day as a rest day', async () => {
      const user = await padelPlayer();
      const program = await planned(user);
      const [first] = program.sessions;
      const restDate = '2030-01-01';
      api.ai.queue(answer());
      api.ai.queue(answer());

      await askAbout(user, { kind: AdviceTopicKind.Day, date: first!.date }, AdviceQuestion.WhyDay);
      const day = sentData();
      await askAbout(user, { kind: AdviceTopicKind.Day, date: restDate }, AdviceQuestion.WhyDay);
      const rest = sentData();

      expect(day).toMatchObject({ topic: 'day', related: [first!.focus] });
      expect(day.names).toEqual(first!.exercises.map(({ name }) => name.en));
      expect(rest).toMatchObject({ topic: 'day', names: [], related: ['rest day'] });
    });

    it('describes a week by the focuses of its Sessions, and refuses a week that is not stored', async () => {
      const user = await padelPlayer();
      const program = await planned(user);
      const weekStart = program.block.startsOn;
      api.ai.queue(answer());

      const ok = await askAbout(
        user,
        { kind: AdviceTopicKind.Week, startsOn: weekStart },
        AdviceQuestion.WhyWeek,
      );
      const bad = await askAbout(
        user,
        { kind: AdviceTopicKind.Week, startsOn: '2030-01-07' },
        AdviceQuestion.WhyWeek,
      );

      expect(ok.status).toBe(200);
      expect(sentData()).toMatchObject({ topic: 'week', names: [] });
      expect(sentData().related.length).toBeGreaterThan(0);
      expect(bad.status).toBe(400);
    });

    it('names an Event by its kind only, never its day, sport or minutes', async () => {
      const user = await padelPlayer();
      await planned(user);
      const event = await addEventFor(user, '2026-12-20');
      api.ai.queue(answer());

      await askAbout(
        user,
        { kind: AdviceTopicKind.Event, activityId: event.id },
        AdviceQuestion.AboutEvent,
      );

      expect(sentData()).toEqual({
        locale: Locale.En,
        topic: 'event',
        names: ['tournament'],
        related: [],
      });
    });

    it('carries the pending suggestion of an Event, its day and its week, chosen by the rules', async () => {
      const user = await padelPlayer();
      const program = await planned(user);
      const event = await addEventFor(user, SAT);
      expect(event.suggestionId).not.toBeNull();
      const weekStart = program.block.startsOn;
      api.ai.queue(answer());
      api.ai.queue(answer());
      api.ai.queue(answer());

      const forEvent = await askAbout(
        user,
        { kind: AdviceTopicKind.Event, activityId: event.id },
        AdviceQuestion.AboutEvent,
      );
      const forDay = await askAbout(
        user,
        { kind: AdviceTopicKind.Day, date: SAT },
        AdviceQuestion.WhyDay,
      );
      const forWeek = await askAbout(
        user,
        { kind: AdviceTopicKind.Week, startsOn: weekStart },
        AdviceQuestion.WhyWeek,
      );

      for (const { body } of [forEvent, forDay, forWeek]) {
        expect(adviceResultSchema.parse(body)).toEqual({
          status: AdviceStatus.Ok,
          text: ANSWER,
          suggestionId: event.suggestionId,
        });
      }
    });

    it('carries no suggestion for an Event far from any heavy Session', async () => {
      const user = await padelPlayer();
      await planned(user);
      const far = await addEventFor(user, '2027-03-01');
      api.ai.queue(answer());

      const { body } = await askAbout(
        user,
        { kind: AdviceTopicKind.Event, activityId: far.id },
        AdviceQuestion.AboutEvent,
      );

      expect(adviceResultSchema.parse(body)).toEqual({ status: AdviceStatus.Ok, text: ANSWER });
      expect(far.suggestionId).toBeNull();
    });

    it('turns away an Event that is not the person’s or was cancelled, and a question the topic does not offer', async () => {
      const owner = await padelPlayer();
      await planned(owner);
      const event = await addEventFor(owner, SAT);
      const other = await padelPlayer();
      const before = api.ai.calls.length;

      const theirs = await askAbout(
        other,
        { kind: AdviceTopicKind.Event, activityId: event.id },
        AdviceQuestion.AboutEvent,
      );
      await owner.call(HttpMethod.Post, cancelEventPath(event.id));
      const cancelled = await askAbout(
        owner,
        { kind: AdviceTopicKind.Event, activityId: event.id },
        AdviceQuestion.AboutEvent,
      );
      const wrong = await ask(owner, {
        topic: { kind: AdviceTopicKind.Day, date: SAT },
        question: AdviceQuestion.WhyWeek,
      });

      expect([theirs.status, cancelled.status, wrong.status]).toEqual([400, 400, 400]);
      expect(api.ai.calls.length).toBe(before);
    });

    it('never sends a Check-in, a body area, a date or the person in the prompt of these topics', async () => {
      const user = await padelPlayer();
      const program = await planned(user);
      await user.call(
        HttpMethod.Post,
        ApiPath.Screening,
        screeningSubmission([ScreeningQuestion.BoneJointMuscle]),
      );
      const event = await addEventFor(user, SAT);
      const weekStart = program.block.startsOn;
      const topics: [AdviceRequest['topic'], AdviceQuestion][] = [
        [{ kind: AdviceTopicKind.Day, date: SAT }, AdviceQuestion.WhyDay],
        [{ kind: AdviceTopicKind.Week, startsOn: weekStart }, AdviceQuestion.WhyWeek],
        [{ kind: AdviceTopicKind.Event, activityId: event.id }, AdviceQuestion.AboutEvent],
      ];
      for (const [topic, question] of topics) {
        api.ai.queue(answer());
        await askAbout(user, topic, question);
        const data = JSON.stringify(sentData()).toLowerCase();
        for (const secret of ['knee', user.userId, 'sleep', 'soreness', 'energy', 'peanut']) {
          expect(data).not.toContain(secret.toLowerCase());
        }
        expect(data).not.toMatch(/\d{4}-\d{2}-\d{2}/);
      }
    });
  });

  describe('what never reaches the model', () => {
    it('sends no allergen, dislike, goal or personal detail in the prompt', async () => {
      const user = await padelPlayer();
      await putSetup(user, setupOf({ allergens: [Allergen.Peanuts], dislikes: ['okra'] }));
      await user.call(
        HttpMethod.Post,
        ApiPath.Screening,
        screeningSubmission([ScreeningQuestion.BoneJointMuscle]),
      );
      api.ai.queue(answer());

      await ask(user, planRequest);

      const { prompt } = api.ai.calls.at(-1)!;
      for (const secret of ['okra', 'peanut', 'knee', user.userId, 'weight', 'height']) {
        expect(prompt.toLowerCase()).not.toContain(secret.toLowerCase());
      }
    });

    it('keeps the question and the answer out of the call log, which records only the outcome', async () => {
      const user = await padelPlayer();
      api.ai.queue(answer('Steady weeks.'));

      await ask(user, planRequest);

      const calls = await callsOf(user);
      expect(calls).toHaveLength(1);
      expect(calls[0]).toMatchObject({ purpose: AiPurpose.Advice, outcome: LlmOutcome.Accepted });
      expect(JSON.stringify(calls)).not.toContain('Steady weeks');
      expect(JSON.stringify(calls)).not.toContain(user.userId);
    });
  });

  describe('answers that are refused', () => {
    const refusals: [string, string, AdviceProblem][] = [
      ['a never-advise term', 'Take creatine before you train.', AdviceProblem.NeverAdvise],
      ['a number', 'Do 3 sets of 10 and rest well.', AdviceProblem.Number],
    ];
    it.each(refusals)(
      'refuses %s, makes no second call, and says it has none',
      async (_name, text, problem) => {
        const user = await padelPlayer();
        api.ai.queue(answer(text));

        const { body } = await ask(user, planRequest);

        expect(body).toEqual({
          status: AdviceStatus.Unavailable,
          reason: AdviceUnavailableReason.Failed,
        });
        const calls = await callsOf(user);
        expect(calls.map(({ outcome, detail }) => [outcome, detail])).toEqual([
          [LlmOutcome.Rejected, problem],
        ]);
      },
    );

    it('spends one call per question: a refused answer is not retried, the next question is a new call', async () => {
      const user = await padelPlayer();
      api.ai.queue(answer('Take creatine before you train.'));
      api.ai.queue(answer());

      const refused = await ask(user, planRequest);
      const asked = await ask(user, planRequest);

      expect(refused.body).toMatchObject({ status: AdviceStatus.Unavailable });
      expect(asked.body).toEqual({ status: AdviceStatus.Ok, text: ANSWER });
      expect(await callsOf(user)).toHaveLength(2);
    });

    it('says it has none when the provider fails, and for an answer over the length limit', async () => {
      const user = await padelPlayer();
      api.ai.queueFailure();
      const failed = await ask(user, planRequest);
      api.ai.queue(answer('x'.repeat(ADVICE_ANSWER_MAX_LENGTH + 1)));
      const tooLong = await ask(user, planRequest);

      for (const { body } of [failed, tooLong]) {
        expect(body).toEqual({
          status: AdviceStatus.Unavailable,
          reason: AdviceUnavailableReason.Failed,
        });
      }
    });

    it('asks a Greek-language person for Greek, and refuses an English answer', async () => {
      const user = await padelPlayer({ submission: { ...padelPersona(), locale: Locale.El } });
      api.ai.queue(answer());
      const refused = await ask(user, planRequest);
      api.ai.queue(answer('Σταθερή δουλειά γύρω από το άθλημά σου.'));
      const accepted = await ask(user, planRequest);

      expect(dataOf(api.ai.calls.at(-1)!).locale).toBe(Locale.El);
      expect(refused.body).toMatchObject({ status: AdviceStatus.Unavailable });
      expect(accepted.body).toMatchObject({ status: AdviceStatus.Ok });
      expect((await callsOf(user))[0]?.detail).toBe(AdviceProblem.NotInLocale);
    });
  });

  describe('when there is no answer to give', () => {
    const ownApi = async (options: TestApiOptions) => {
      const database = await createScratchDatabase(EXERCISE_DATA_DIR);
      const own = await startTestApi({
        databaseUrl: database.url,
        now: () => PROGRAM_NOW,
        ...options,
      });
      cleanups.push(async () => {
        await own.close();
        await database.drop();
      });
      await approveSport(own, LaunchSport.Padel);
      return own;
    };

    it('says advice is not available while no AI is switched on (Phase A), calling nothing', async () => {
      const own = await ownApi({ aiProvider: unavailableAiProvider });
      const user = await programUser(own, { submission: padelPersona() });

      const response = await user.call(HttpMethod.Post, ApiPath.Advice, planRequest);

      expect(await response.json()).toEqual({
        status: AdviceStatus.Unavailable,
        reason: AdviceUnavailableReason.NotAvailable,
      });
      expect(own.ai.calls).toHaveLength(0);
    });

    it('says the person used their calls once the daily cap is reached', async () => {
      const own = await ownApi({ aiLimits: { userCallsPerDay: 0 } });
      const user = await programUser(own, { submission: padelPersona() });

      const response = await user.call(HttpMethod.Post, ApiPath.Advice, planRequest);

      expect(await response.json()).toEqual({
        status: AdviceStatus.Unavailable,
        reason: AdviceUnavailableReason.Capped,
      });
      expect(own.ai.calls).toHaveLength(0);
    });
  });

  describe('bad requests', () => {
    it('turns away a body that does not fit, a question the topic does not offer and an id that does not exist, with 400, never echoed', async () => {
      const user = await padelPlayer();
      const bad: unknown[] = [
        undefined,
        {},
        { topic: { kind: 'nonsense' }, question: AdviceQuestion.WhyPlan },
        { topic: { kind: AdviceTopicKind.Plan }, question: 'tell me a secret' },
        { topic: { kind: AdviceTopicKind.Plan }, question: AdviceQuestion.HowToDo },
        {
          topic: { kind: AdviceTopicKind.Meal, ingredientIds: [] },
          question: AdviceQuestion.WhyMeal,
        },
        {
          topic: { kind: AdviceTopicKind.Meal, ingredientIds: ['not-a-food'] },
          question: AdviceQuestion.WhyMeal,
        },
        {
          topic: { kind: AdviceTopicKind.Exercise, exerciseId: 'not-an-exercise' },
          question: AdviceQuestion.HowToDo,
        },
        {
          topic: { kind: AdviceTopicKind.Session, sessionId: crypto.randomUUID() },
          question: AdviceQuestion.WhySession,
        },
        { ...planRequest, secret: 'x' },
      ];
      const before = api.ai.calls.length;

      for (const body of bad.slice(0, -1)) {
        const { status, body: answerBody } = await ask(user, body);
        expect(status).toBe(400);
        expect(answerBody).toEqual({ error: ApiErrorCode.InvalidRequest });
      }
      expect(api.ai.calls.length).toBe(before);
    });

    it('never describes a Session that belongs to someone else', async () => {
      const other = await padelPlayer();
      const before = api.ai.calls.length;

      const { status } = await ask(other, {
        topic: { kind: AdviceTopicKind.Session, sessionId: week.sessions[0]!.id },
        question: AdviceQuestion.WhySession,
      });

      expect(status).toBe(400);
      expect(api.ai.calls.length).toBe(before);
    });

    it('answers 401 without a token', async () => {
      const user = await padelPlayer();
      const response = await user.call(HttpMethod.Post, ApiPath.Advice, planRequest, false);
      expect(response.status).toBe(401);
    });
  });
});
