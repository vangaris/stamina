import {
  ApiPath,
  HttpMethod,
  HttpStatus,
  createApiClient,
  consentStateSchema,
  reminderPath,
  userExportSchema,
} from '@stamina/contracts';
import { ConsentPurpose } from '@stamina/domain';
import { Locale } from '@stamina/i18n';
import { eq } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { consent } from '../src/db/schema.ts';
import { ApiErrorCode } from '../src/enums/api-error-code.ts';
import { HEALTH_DATA_PATHS } from '../src/safety/config.ts';
import { checkinOf, getLatestCheckin, postCheckin } from './support/checkin-fixtures.ts';
import { FIXTURE_LIBRARY_DIR } from './support/exercise-library-dir.ts';
import { reminderSettingsOf, saveReminders } from './support/reminder-fixtures.ts';
import {
  consentToBoth,
  newUser,
  saveProfileFor,
  type FixtureUser,
  type TestApi,
} from './support/safety-fixtures.ts';
import { createScratchDatabase, type ScratchDatabase } from './support/scratch-database.ts';
import { startTestApi } from './support/test-api.ts';

const CONSENT_REQUIRED = { error: ApiErrorCode.ConsentRequired };
const DAY = '2026-11-08';
/** 09:00 in Athens on `DAY`. */
const REMINDER_DUE = new Date(`${DAY}T07:00:00Z`);

/** One request per health-data prefix (and some subpaths): none may get past the consent gate. */
const GATED_REQUESTS: readonly { method: HttpMethod; path: string }[] = [
  { method: HttpMethod.Post, path: ApiPath.Screening },
  { method: HttpMethod.Post, path: ApiPath.DoctorOk },
  { method: HttpMethod.Post, path: ApiPath.ScreeningRecheck },
  { method: HttpMethod.Post, path: ApiPath.StopFlags },
  { method: HttpMethod.Post, path: `${ApiPath.StopFlags}/confirm` },
  { method: HttpMethod.Get, path: ApiPath.Program },
  { method: HttpMethod.Get, path: `${ApiPath.Calendar}?from=2026-11-09&to=2026-11-15` },
  { method: HttpMethod.Get, path: ApiPath.ChangeSets },
  { method: HttpMethod.Post, path: `${ApiPath.ChangeSets}/${crypto.randomUUID()}/undo` },
  { method: HttpMethod.Post, path: `${ApiPath.Checkins}/correct` },
  { method: HttpMethod.Post, path: ApiPath.Program },
  { method: HttpMethod.Get, path: `${ApiPath.Sessions}/${crypto.randomUUID()}` },
  { method: HttpMethod.Post, path: `${ApiPath.Sessions}/${crypto.randomUUID()}/sets` },
  { method: HttpMethod.Post, path: `${ApiPath.Sessions}/${crypto.randomUUID()}/finish` },
  { method: HttpMethod.Post, path: ApiPath.Activities },
  { method: HttpMethod.Get, path: `${ApiPath.Activities}/week` },
  { method: HttpMethod.Post, path: ApiPath.Checkins },
  { method: HttpMethod.Get, path: `${ApiPath.Checkins}/latest` },
  { method: HttpMethod.Get, path: ApiPath.Adaptations },
  { method: HttpMethod.Post, path: `${ApiPath.Adaptations}/${crypto.randomUUID()}/accept` },
  { method: HttpMethod.Get, path: ApiPath.Progress },
  { method: HttpMethod.Post, path: ApiPath.WeighIns },
  { method: HttpMethod.Get, path: ApiPath.Nutrition },
  { method: HttpMethod.Put, path: `${ApiPath.Nutrition}/setup` },
  { method: HttpMethod.Put, path: `${ApiPath.Nutrition}/dislikes` },
  { method: HttpMethod.Post, path: `${ApiPath.Nutrition}/another-idea` },
  { method: HttpMethod.Post, path: ApiPath.Water },
  { method: HttpMethod.Post, path: ApiPath.MealLogs },
  { method: HttpMethod.Get, path: ApiPath.ExerciseDislikes },
  { method: HttpMethod.Put, path: ApiPath.ExerciseDislikes },
  { method: HttpMethod.Get, path: ApiPath.ExerciseLikes },
  { method: HttpMethod.Put, path: ApiPath.ExerciseLikes },
  { method: HttpMethod.Post, path: ApiPath.Advice },
];

describe('POST /consent/withdraw', () => {
  let api: TestApi;
  let scratch: ScratchDatabase;
  beforeAll(async () => {
    scratch = await createScratchDatabase(FIXTURE_LIBRARY_DIR);
    api = await startTestApi({ databaseUrl: scratch.url });
  });
  afterAll(async () => {
    await api.close();
    await scratch.drop();
  });

  const withdraw = (user: FixtureUser, body: unknown = { purpose: ConsentPurpose.HealthData }) =>
    user.call(HttpMethod.Post, ApiPath.ConsentWithdraw, body);
  const grantHealthData = (user: FixtureUser) =>
    user.call(HttpMethod.Post, ApiPath.Consent, {
      purpose: ConsentPurpose.HealthData,
      locale: Locale.En,
    });
  const consentRows = (userId: string) =>
    api.db.select().from(consent).where(eq(consent.userId, userId));
  const consented = async () => {
    const user = await newUser(api);
    await saveProfileFor(api, user);
    await consentToBoth(user);
    return user;
  };
  const stateOf = async (response: Response) => consentStateSchema.parse(await response.json());

  it('covers every health-data prefix in the gate list the requests below are drawn from', () => {
    const prefixes = HEALTH_DATA_PATHS.filter(
      (path) => !GATED_REQUESTS.some((request) => request.path.startsWith(path)),
    );

    expect(prefixes).toEqual([]);
  });

  describe('the request', () => {
    it('answers 401 without a token and changes nothing', async () => {
      const user = await consented();

      const response = await user.call(
        HttpMethod.Post,
        ApiPath.ConsentWithdraw,
        { purpose: ConsentPurpose.HealthData },
        false,
      );

      expect(response.status).toBe(HttpStatus.Unauthorized);
      expect((await consentRows(user.userId)).every((row) => row.withdrawnAt === null)).toBe(true);
    });

    it('answers 400 for a body that is not a health-data withdrawal, and withdraws nothing', async () => {
      const user = await consented();

      for (const body of ['nope', {}, { purpose: ConsentPurpose.Disclaimer }, { purpose: 'x' }]) {
        const response = await withdraw(user, body);

        expect(response.status).toBe(HttpStatus.BadRequest);
        expect(await response.json()).toEqual({ error: ApiErrorCode.InvalidRequest });
      }
      expect((await consentRows(user.userId)).every((row) => row.withdrawnAt === null)).toBe(true);
    });

    it('is readable through the typed client', async () => {
      const user = await consented();
      const client = createApiClient({ baseUrl: api.baseUrl, getToken: async () => user.token });

      expect(await client.withdrawConsent({ purpose: ConsentPurpose.HealthData })).toEqual({
        granted: [ConsentPurpose.Disclaimer],
      });
    });
  });

  describe('withdrawing', () => {
    it('stamps withdrawn_at on the health-data grant, keeps every row and leaves the disclaimer', async () => {
      const user = await consented();
      const before = await consentRows(user.userId);

      const response = await withdraw(user);

      expect(response.status).toBe(HttpStatus.Ok);
      expect(await stateOf(response)).toEqual({ granted: [ConsentPurpose.Disclaimer] });
      const after = await consentRows(user.userId);
      expect(after).toHaveLength(before.length);
      const health = after.find((row) => row.purpose === ConsentPurpose.HealthData)!;
      const healthBefore = before.find((row) => row.purpose === ConsentPurpose.HealthData)!;
      expect(health.withdrawnAt).toBeInstanceOf(Date);
      expect({ ...health, withdrawnAt: null }).toEqual(healthBefore);
      expect(
        after.find((row) => row.purpose === ConsentPurpose.Disclaimer)!.withdrawnAt,
      ).toBeNull();
    });

    it('is idempotent: a second withdrawal answers 200 and does not move the timestamp', async () => {
      const user = await consented();
      await withdraw(user);
      const first = (await consentRows(user.userId)).find(
        (row) => row.purpose === ConsentPurpose.HealthData,
      )!;

      const again = await withdraw(user);

      expect(again.status).toBe(HttpStatus.Ok);
      expect(await stateOf(again)).toEqual({ granted: [ConsentPurpose.Disclaimer] });
      const second = (await consentRows(user.userId)).find(
        (row) => row.purpose === ConsentPurpose.HealthData,
      )!;
      expect(second.withdrawnAt).toEqual(first.withdrawnAt);
    });

    it('answers 200 for someone who never consented, and stores nothing', async () => {
      const user = await newUser(api);

      const response = await withdraw(user);

      expect(response.status).toBe(HttpStatus.Ok);
      expect(await stateOf(response)).toEqual({ granted: [] });
      expect(await consentRows(user.userId)).toEqual([]);
    });

    it('touches nobody else’s consent', async () => {
      const [user, other] = [await consented(), await consented()];

      await withdraw(user);

      expect((await consentRows(other.userId)).every((row) => row.withdrawnAt === null)).toBe(true);
    });
  });

  describe('after withdrawing', () => {
    it('answers 403 consent_required on every health-data route, before looking at the request', async () => {
      const user = await consented();
      await withdraw(user);

      for (const { method, path } of GATED_REQUESTS) {
        const response = await user.call(method, path, method === HttpMethod.Get ? undefined : {});
        expect([method, path, response.status]).toEqual([method, path, HttpStatus.Forbidden]);
        expect(await response.json()).toEqual(CONSENT_REQUIRED);
      }
    });

    it('still answers 401, not 403, without a token', async () => {
      const user = await consented();
      await withdraw(user);

      const response = await user.call(HttpMethod.Get, ApiPath.Progress, undefined, false);

      expect(response.status).toBe(HttpStatus.Unauthorized);
    });

    it('keeps the routes that hold no health data working', async () => {
      const user = await consented();
      await withdraw(user);

      const calls = [
        [HttpMethod.Get, ApiPath.Health],
        [HttpMethod.Get, ApiPath.Me],
        [HttpMethod.Get, ApiPath.MeExport],
        [HttpMethod.Get, ApiPath.Safety],
        [HttpMethod.Get, ApiPath.Profile],
        [HttpMethod.Get, ApiPath.Exercises],
        [HttpMethod.Get, ApiPath.Sports],
        [HttpMethod.Get, reminderPath()],
        [HttpMethod.Put, reminderPath(), reminderSettingsOf()],
        [HttpMethod.Post, ApiPath.ConsentWithdraw, { purpose: ConsentPurpose.HealthData }],
      ] as const;
      for (const [method, path, body] of calls) {
        const response = await user.call(method, path, body);
        expect([method, path, response.status]).toEqual([method, path, HttpStatus.Ok]);
      }
      const client = createApiClient({ baseUrl: api.baseUrl, getToken: async () => user.token });
      expect((await client.getSafety()).granted).toEqual([ConsentPurpose.Disclaimer]);
    });

    it('keeps the data, which the export still holds, with the withdrawal in it', async () => {
      const user = await consented();
      await postCheckin(user, checkinOf(DAY));
      await withdraw(user);

      const response = await user.call(HttpMethod.Get, ApiPath.MeExport);

      expect(response.status).toBe(HttpStatus.Ok);
      const exported = userExportSchema.parse(await response.json());
      expect(exported.checkins).toHaveLength(1);
      const health = exported.consents.find((row) => row.purpose === ConsentPurpose.HealthData)!;
      expect(health.withdrawnAt).not.toBeNull();
    });

    it('stores nothing new while withdrawn, and deletion still works', async () => {
      const user = await consented();
      await postCheckin(user, checkinOf(DAY));
      await withdraw(user);

      const refused = await user.call(HttpMethod.Post, ApiPath.Checkins, checkinOf('2026-11-09'));
      const deleted = await user.call(HttpMethod.Delete, ApiPath.Me);

      expect(refused.status).toBe(HttpStatus.Forbidden);
      expect(deleted.status).toBe(HttpStatus.NoContent);
      expect(await consentRows(user.userId)).toEqual([]);
    });

    it('works again once the person grants the consent again, and the history keeps both grants', async () => {
      const user = await consented();
      await postCheckin(user, checkinOf(DAY));
      await withdraw(user);
      expect((await user.call(HttpMethod.Get, `${ApiPath.Checkins}/latest`)).status).toBe(
        HttpStatus.Forbidden,
      );

      const granted = await grantHealthData(user);

      expect(await stateOf(granted)).toEqual({
        granted: [ConsentPurpose.Disclaimer, ConsentPurpose.HealthData],
      });
      expect((await getLatestCheckin(user))?.date).toBe(DAY);
      const health = (await consentRows(user.userId)).filter(
        (row) => row.purpose === ConsentPurpose.HealthData,
      );
      expect(health.map((row) => row.withdrawnAt !== null).sort()).toEqual([false, true]);
    });

    it('can be withdrawn again after a re-grant', async () => {
      const user = await consented();
      await withdraw(user);
      await grantHealthData(user);

      const response = await withdraw(user);

      expect(await stateOf(response)).toEqual({ granted: [ConsentPurpose.Disclaimer] });
      expect((await user.call(HttpMethod.Get, ApiPath.Progress)).status).toBe(HttpStatus.Forbidden);
    });
  });

  describe('someone who never gave the consent', () => {
    it('is not stopped by the withdrawal gate (Screening refuses them on its own)', async () => {
      const user = await newUser(api);

      const response = await user.call(HttpMethod.Get, ApiPath.Progress);

      expect(response.status).not.toBe(HttpStatus.Forbidden);
    });
  });

  describe('the Check-in reminder run', () => {
    const setUpReminder = async () => {
      const user = await consented();
      const email = `${crypto.randomUUID()}@example.com`;
      await saveReminders(user, reminderSettingsOf({ email }));
      return { user, email };
    };

    it('skips people who withdrew, and sends to the rest', async () => {
      const [stays, leaves] = [await setUpReminder(), await setUpReminder()];
      await withdraw(leaves.user);
      api.email.reset();

      const result = await api.sendReminders(REMINDER_DUE);

      expect(result).toMatchObject({ considered: expect.any(Number), failed: 0 });
      const recipients = api.email.sent.map((message) => message.to);
      expect(recipients).toContain(stays.email);
      expect(recipients).not.toContain(leaves.email);
    });

    it('sends to them again once they consent again', async () => {
      const { user, email } = await setUpReminder();
      await withdraw(user);
      await grantHealthData(user);
      api.email.reset();

      await api.sendReminders(REMINDER_DUE);

      expect(api.email.sent.map((message) => message.to)).toContain(email);
    });
  });
});
