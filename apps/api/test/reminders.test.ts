import {
  ApiPath,
  HttpMethod,
  ReminderSubpath,
  userExportSchema,
  type PushSubscriptionJson,
  type ReminderSettings,
} from '@stamina/contracts';
import { Locale } from '@stamina/i18n';
import { eq, sql } from 'drizzle-orm';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { appUser, reminder } from '../src/db/schema.ts';
import { claimReminderDay } from '../src/reminders/claim-reminder-day.ts';
import { withUser } from '../src/db/with-user.ts';
import { ApiErrorCode } from '../src/enums/api-error-code.ts';
import {
  EmailOutcome,
  PushOutcome,
  REMINDER_COPY,
  unavailablePushSender,
  type ReminderRunResult,
} from '../src/reminders/index.ts';
import { checkinOf, postCheckin } from './support/checkin-fixtures.ts';
import { FIXTURE_LIBRARY_DIR } from './support/exercise-library-dir.ts';
import { issueInvite, validSubmission } from './support/profile-fixtures.ts';
import { queryRows } from './support/query-rows.ts';
import {
  callReminders,
  getReminders,
  pushSubscriptionOf,
  reminderRowOf,
  reminderSettingsOf,
  removeSubscription,
  saveReminders,
  saveSubscription,
} from './support/reminder-fixtures.ts';
import {
  PG_INSUFFICIENT_PRIVILEGE,
  newUser,
  type FixtureUser,
  type TestApi,
} from './support/safety-fixtures.ts';
import { createScratchDatabase, type ScratchDatabase } from './support/scratch-database.ts';
import { TEST_WEB_ORIGIN, startTestApi } from './support/test-api.ts';

const VAPID_PUBLIC_KEY =
  'BEl62iUYgUivxIkv69yViEuiBIa-Ib9-SkvMeAtA3LFgDzkrxZJjSgSnfckjBJuBkr3qBUYIHBQFLXYp5Nksh8U';
const ATHENS = 'Europe/Athens';
const LOS_ANGELES = 'America/Los_Angeles';
const AUCKLAND = 'Pacific/Auckland';
/** A Sunday in November 2026: Athens is on UTC+2, Los Angeles on UTC-8, Auckland on UTC+13. */
const DAY = '2026-11-08';

/** Endpoints the server must never post to: not a push service (private, local, look-alike, with credentials). */
const NOT_PUSH_SERVICE_ENDPOINTS = [
  'https://127.0.0.1/x',
  'https://evil.example/x',
  'https://u:p@fcm.googleapis.com/x',
  'https://fcm.googleapis.com.evil.example/x',
  'https://localhost/x',
];
/** One endpoint on each push service the server accepts. */
const PUSH_SERVICE_ENDPOINTS = [
  'https://fcm.googleapis.com/fcm/send/abc',
  'https://updates.push.services.mozilla.com/wpush/v2/abc',
  'https://web.push.apple.com/abc',
  'https://wns2-par02p.notify.windows.com/w/?token=abc',
];

const at = (utc: string) => new Date(`${utc}Z`);
/** What a run reports: zero for every count the test does not name. */
const counts = (overrides: Partial<ReminderRunResult> = {}): ReminderRunResult => ({
  considered: 0,
  sentPush: 0,
  sentEmail: 0,
  skipped: 0,
  failed: 0,
  ...overrides,
});

describe('Reminders', () => {
  let scratch: ScratchDatabase;
  let api: TestApi;
  let clock = at(`${DAY}T05:00:00`);

  beforeAll(async () => {
    scratch = await createScratchDatabase(FIXTURE_LIBRARY_DIR);
    api = await startTestApi({
      databaseUrl: scratch.url,
      now: () => clock,
      vapidPublicKey: VAPID_PUBLIC_KEY,
    });
  });
  afterAll(async () => {
    await api.close();
    await scratch.drop();
  });
  // The sender reads every person's reminder, so each test starts from an empty table.
  beforeEach(async () => {
    clock = at(`${DAY}T05:00:00`);
    await api.db.delete(reminder);
    api.push.reset();
    api.email.reset();
  });

  /** Moves the clock to `utc` and runs the sender once, as the cron trigger would. */
  const runAt = (utc: string) => {
    clock = at(utc);
    return api.sendReminders();
  };

  /** A person with saved settings, and a registered device when asked. */
  async function person(
    overrides: Partial<ReminderSettings> = {},
    device: PushSubscriptionJson | boolean = false,
  ): Promise<FixtureUser> {
    const user = await newUser(api);
    await saveReminders(user, reminderSettingsOf(overrides));
    if (device) await saveSubscription(user, device === true ? pushSubscriptionOf() : device);
    return user;
  }

  /** Saves a profile in `locale` for the person: reminders speak the profile's language. */
  async function setLanguage(user: FixtureUser, locale: Locale) {
    const inviteCode = await issueInvite(api.db);
    const response = await user.call(
      HttpMethod.Post,
      ApiPath.Profile,
      validSubmission({ locale, inviteCode }),
    );
    expect(response.status).toBe(200);
  }

  describe('the settings', () => {
    it('are empty before the first save and round trip afterwards, the last save winning', async () => {
      const user = await newUser(api);
      expect(await getReminders(user)).toEqual({
        reminder: null,
        pushSubscribed: false,
        vapidPublicKey: VAPID_PUBLIC_KEY,
      });

      const settings = reminderSettingsOf({ time: '07:45', timeZone: LOS_ANGELES, email: null });
      expect(await saveReminders(user, settings)).toEqual({
        reminder: settings,
        pushSubscribed: false,
        vapidPublicKey: VAPID_PUBLIC_KEY,
      });
      expect((await getReminders(user)).reminder).toEqual(settings);

      const turnedOff = { ...settings, enabled: false, email: 'me@example.com' };
      await saveReminders(user, turnedOff);
      expect((await getReminders(user)).reminder).toEqual(turnedOff);
    });

    it('offer no key to subscribe with while push is not configured', async () => {
      const bare = await startTestApi({ databaseUrl: scratch.url });
      try {
        const user = await newUser(bare);

        expect((await getReminders(user)).vapidPublicKey).toBeNull();
      } finally {
        await bare.close();
      }
    });

    it.each(['00:00', '09:15', '12:30', '23:45'])('accept the quarter hour %s', async (time) => {
      const user = await newUser(api);

      expect((await saveReminders(user, reminderSettingsOf({ time }))).reminder?.time).toBe(time);
    });

    it('answer 400 for a body that is not valid settings, and store nothing', async () => {
      const user = await newUser(api);
      const good = reminderSettingsOf();
      const bad: unknown[] = [
        undefined,
        {},
        [],
        { ...good, enabled: 'yes' },
        { ...good, time: '09:10' },
        { ...good, time: '9:00' },
        { ...good, time: '24:00' },
        { ...good, time: '09:60' },
        { ...good, timeZone: 'Mars/Olympus_Mons' },
        { ...good, timeZone: '' },
        { ...good, email: 'nope' },
        { ...good, email: undefined },
        { ...good, email: `${'a'.repeat(250)}@example.com` },
      ];

      for (const body of bad) {
        const response = await callReminders(user, HttpMethod.Put, undefined, body);
        expect(response.status).toBe(400);
        expect(await response.json()).toEqual({ error: ApiErrorCode.InvalidRequest });
      }
      expect(await reminderRowOf(api, user)).toBeUndefined();
    });

    it('answer 401 without a token on every route', async () => {
      const user = await newUser(api);
      const calls: [HttpMethod, ReminderSubpath | undefined, unknown][] = [
        [HttpMethod.Get, undefined, undefined],
        [HttpMethod.Put, undefined, reminderSettingsOf()],
        [HttpMethod.Put, ReminderSubpath.PushSubscription, pushSubscriptionOf()],
        [HttpMethod.Delete, ReminderSubpath.PushSubscription, undefined],
      ];

      for (const [method, subpath, body] of calls) {
        const response = await callReminders(user, method, subpath, body, false);
        expect(response.status).toBe(401);
        expect(await response.json()).toEqual({ error: ApiErrorCode.Unauthorized });
      }
      expect(await reminderRowOf(api, user)).toBeUndefined();
    });

    it('keep the device and the sent day when only the email or the switch changes, and forget the sent day when the time or the zone does', async () => {
      const user = await person({ time: '09:00', timeZone: ATHENS }, true);
      await runAt(`${DAY}T07:00:00`);
      const device = (await reminderRowOf(api, user))?.pushEndpoint;
      expect(device).toBeTruthy();
      expect((await reminderRowOf(api, user))?.lastSentOn).toBe(DAY);

      await saveReminders(user, reminderSettingsOf({ email: 'other@example.com' }));
      await saveReminders(user, reminderSettingsOf({ enabled: false }));
      await saveReminders(user, reminderSettingsOf());
      expect(await reminderRowOf(api, user)).toMatchObject({
        lastSentOn: DAY,
        pushEndpoint: device,
      });

      await saveReminders(user, reminderSettingsOf({ time: '09:30' }));
      expect(await reminderRowOf(api, user)).toMatchObject({
        lastSentOn: null,
        pushEndpoint: device,
      });

      await api.db
        .update(reminder)
        .set({ lastSentOn: DAY })
        .where(eq(reminder.userId, user.userId));
      await saveReminders(user, reminderSettingsOf({ time: '09:30', timeZone: 'Europe/London' }));
      expect(await reminderRowOf(api, user)).toMatchObject({
        lastSentOn: null,
        pushEndpoint: device,
      });
    });

    it('never send on their own: saving or changing only stores', async () => {
      clock = at(`${DAY}T07:00:00`);
      const user = await person({ time: '09:00', timeZone: ATHENS }, true);
      await saveReminders(user, reminderSettingsOf({ time: '09:15' }));
      await getReminders(user);

      expect(api.push.sent).toEqual([]);
      expect(api.email.sent).toEqual([]);
    });
  });

  describe('the registered device', () => {
    it('can be registered before any settings, kept when they are saved, replaced and removed', async () => {
      const user = await newUser(api);
      const first = pushSubscriptionOf();

      expect(await saveSubscription(user, first)).toEqual({
        reminder: null,
        pushSubscribed: true,
        vapidPublicKey: VAPID_PUBLIC_KEY,
      });
      const settings = reminderSettingsOf();
      expect(await saveReminders(user, settings)).toMatchObject({
        reminder: settings,
        pushSubscribed: true,
      });

      const second = pushSubscriptionOf();
      await saveSubscription(user, second);
      expect(await reminderRowOf(api, user)).toMatchObject({
        pushEndpoint: second.endpoint,
        pushP256dh: second.keys.p256dh,
        pushAuth: second.keys.auth,
      });

      expect(await removeSubscription(user)).toMatchObject({
        reminder: settings,
        pushSubscribed: false,
      });
      expect(await reminderRowOf(api, user)).toMatchObject({
        pushEndpoint: null,
        pushP256dh: null,
        pushAuth: null,
      });
      expect(await removeSubscription(user)).toMatchObject({ pushSubscribed: false });
    });

    it('is never in an answer: the state says only whether a device is registered', async () => {
      const subscription = pushSubscriptionOf();
      const user = await person({}, subscription);

      for (const response of [
        await callReminders(user, HttpMethod.Get),
        await callReminders(user, HttpMethod.Put, undefined, reminderSettingsOf()),
        await callReminders(user, HttpMethod.Put, ReminderSubpath.PushSubscription, subscription),
      ]) {
        const text = await response.text();
        expect(text).not.toContain(subscription.endpoint);
        expect(text).not.toContain(subscription.keys.p256dh);
        expect(text).not.toContain(subscription.keys.auth);
      }
    });

    it('removing with nothing stored creates nothing', async () => {
      const user = await newUser(api);

      expect(await removeSubscription(user)).toEqual({
        reminder: null,
        pushSubscribed: false,
        vapidPublicKey: VAPID_PUBLIC_KEY,
      });
      expect(await reminderRowOf(api, user)).toBeUndefined();
    });

    it('answers 400 for a subscription that is not an https endpoint with two base64url keys', async () => {
      const user = await newUser(api);
      const good = pushSubscriptionOf();
      const bad: unknown[] = [
        undefined,
        {},
        { ...good, endpoint: 'http://fcm.googleapis.com/x' },
        { ...good, endpoint: 'not a url' },
        ...NOT_PUSH_SERVICE_ENDPOINTS.map((endpoint) => ({ ...good, endpoint })),
        { ...good, endpoint: `https://fcm.googleapis.com/${'a'.repeat(2100)}` },
        { ...good, keys: { ...good.keys, p256dh: 'not base64url!' } },
        { ...good, keys: { p256dh: good.keys.p256dh } },
        { endpoint: good.endpoint },
      ];

      for (const body of bad) {
        const response = await callReminders(
          user,
          HttpMethod.Put,
          ReminderSubpath.PushSubscription,
          body,
        );
        expect(response.status).toBe(400);
        expect(await response.json()).toEqual({ error: ApiErrorCode.InvalidRequest });
      }
      expect(await reminderRowOf(api, user)).toBeUndefined();
    });
  });

  describe('claiming the day', () => {
    it('is refused when the time or the zone was saved after the run read the settings', async () => {
      const user = await person({ time: '10:00' });
      const read = { userId: user.userId, localTime: '09:00', timeZone: ATHENS };

      expect(await claimReminderDay(api.db, read, DAY)).toBe(false);
      expect(
        await claimReminderDay(api.db, { ...read, localTime: '10:00', timeZone: LOS_ANGELES }, DAY),
      ).toBe(false);
      expect((await reminderRowOf(api, user))?.lastSentOn).toBeNull();
      expect(await claimReminderDay(api.db, { ...read, localTime: '10:00' }, DAY)).toBe(true);
      expect((await reminderRowOf(api, user))?.lastSentOn).toBe(DAY);
    });
  });

  describe('push endpoints', () => {
    it.each(PUSH_SERVICE_ENDPOINTS)('accepts %s', async (endpoint) => {
      const user = await newUser(api);

      const response = await callReminders(
        user,
        HttpMethod.Put,
        ReminderSubpath.PushSubscription,
        pushSubscriptionOf({ endpoint }),
      );

      expect(response.status).toBe(200);
    });
  });

  describe('privacy', () => {
    it('never shows or changes another person’s settings or device', async () => {
      const subscription = pushSubscriptionOf();
      const owner = await person({ time: '06:00', email: 'owner@example.com' }, subscription);
      const stranger = await newUser(api);

      expect(await getReminders(stranger)).toMatchObject({ reminder: null, pushSubscribed: false });
      expect(await removeSubscription(stranger)).toMatchObject({ reminder: null });
      expect(await reminderRowOf(api, owner)).toMatchObject({
        localTime: '06:00',
        pushEndpoint: subscription.endpoint,
      });
    });

    it('lets the app role see and write only its own row, and forces row-level security', async () => {
      const user = await person({ time: '07:00' }, true);
      const stranger = await person({ time: '08:00' });

      const visible = await withUser(api.db, stranger.userId, (tx) => tx.select().from(reminder));
      expect(visible.map((row) => row.userId)).toEqual([stranger.userId]);
      await expect(
        withUser(api.db, stranger.userId, (tx) =>
          tx
            .insert(reminder)
            .values({ userId: user.userId, enabled: true, localTime: '06:00', timeZone: ATHENS }),
        ),
      ).rejects.toMatchObject({ cause: { code: PG_INSUFFICIENT_PRIVILEGE } });

      // Another person's row is invisible to an update or a delete: they change nothing.
      await withUser(api.db, stranger.userId, (tx) =>
        tx
          .update(reminder)
          .set({ email: 'taken@example.com' })
          .where(eq(reminder.userId, user.userId)),
      );
      await withUser(api.db, stranger.userId, (tx) =>
        tx.delete(reminder).where(eq(reminder.userId, user.userId)),
      );
      expect(await reminderRowOf(api, user)).toMatchObject({
        email: 'person@example.com',
        localTime: '07:00',
      });

      const [flags] = await queryRows<{ relforcerowsecurity: boolean }>(
        api.db,
        sql`select relforcerowsecurity from pg_class where relname = 'reminder'`,
      );
      expect(flags).toEqual({ relforcerowsecurity: true });
    });

    it('is in the export without the push keys, and goes with the account', async () => {
      const subscription = pushSubscriptionOf();
      const settings = reminderSettingsOf({ time: '18:30', email: null });
      const user = await person(settings, subscription);

      const response = await user.call(HttpMethod.Get, ApiPath.MeExport);
      const text = await response.text();
      const exported = userExportSchema.parse(JSON.parse(text));

      expect(exported.reminder).toEqual({ ...settings, pushSubscribed: true });
      expect(text).not.toContain(subscription.endpoint);
      expect(text).not.toContain(subscription.keys.auth);
      const deleted = await user.call(HttpMethod.Delete, ApiPath.Me);
      expect(deleted.status).toBe(204);
      expect(await reminderRowOf(api, user)).toBeUndefined();
    });

    it('exports null before any settings, even with a device registered', async () => {
      const user = await newUser(api);
      await saveSubscription(user, pushSubscriptionOf());

      const exported = userExportSchema.parse(
        await (await user.call(HttpMethod.Get, ApiPath.MeExport)).json(),
      );

      expect(exported.reminder).toBeNull();
    });
  });

  describe('when a reminder is due', () => {
    it('sends nothing before the time, one at it and none for the rest of the day, then again the next day', async () => {
      await person({ time: '09:00', timeZone: ATHENS }, true);

      expect(await runAt(`${DAY}T06:45:00`)).toEqual(counts({ considered: 1, skipped: 1 }));
      expect(await runAt(`${DAY}T07:00:00`)).toEqual(counts({ considered: 1, sentPush: 1 }));
      for (const later of ['07:15', '08:45', '12:00', '21:59']) {
        expect(await runAt(`${DAY}T${later}:00`)).toEqual(counts({ considered: 1, skipped: 1 }));
      }
      expect(api.push.sent).toHaveLength(1);

      expect(await runAt('2026-11-09T07:00:00')).toEqual(counts({ considered: 1, sentPush: 1 }));
      expect(api.push.sent).toHaveLength(2);
    });

    it('follows each person’s own time zone: 09:00 comes at a different instant for each', async () => {
      const athens = await person({ time: '09:00', timeZone: ATHENS, email: 'athens@example.com' });
      const la = await person({ time: '09:00', timeZone: LOS_ANGELES, email: 'la@example.com' });
      const nz = await person({ time: '09:00', timeZone: AUCKLAND, email: 'nz@example.com' });
      const recipients = () => api.email.sent.map((message) => message.to);
      const oneSent = counts({ considered: 3, sentEmail: 1, skipped: 2 });

      // 07:00 UTC is 09:00 in Athens, but 23:00 the evening before in Los Angeles and 20:00 in Auckland.
      expect(await runAt(`${DAY}T07:00:00`)).toEqual(oneSent);
      expect(recipients()).toEqual(['athens@example.com']);

      expect(await runAt(`${DAY}T17:00:00`)).toEqual(oneSent);
      expect(recipients()).toEqual(['athens@example.com', 'la@example.com']);

      expect(await runAt(`${DAY}T20:00:00`)).toEqual(oneSent);
      expect(recipients()).toEqual(['athens@example.com', 'la@example.com', 'nz@example.com']);
      expect((await reminderRowOf(api, athens))?.lastSentOn).toBe(DAY);
      expect((await reminderRowOf(api, la))?.lastSentOn).toBe(DAY);
      expect((await reminderRowOf(api, nz))?.lastSentOn).toBe('2026-11-09');
    });

    it('lets a late run still send inside the catch-up window, to its last minute', async () => {
      await person({ time: '09:00', timeZone: ATHENS }, true);

      // 10:59 in Athens is 119 minutes after the chosen time.
      expect((await runAt(`${DAY}T08:59:00`)).sentPush).toBe(1);
    });

    it('sends nothing once the catch-up window is over', async () => {
      await person({ time: '09:00', timeZone: ATHENS }, true);

      // 11:00 in Athens is 120 minutes after the chosen time.
      expect(await runAt(`${DAY}T09:00:00`)).toEqual(counts({ considered: 1, skipped: 1 }));
      expect(api.push.sent).toEqual([]);
    });

    it('is due at the quarter hour chosen, not before', async () => {
      await person({ time: '09:15', timeZone: ATHENS }, true);

      expect((await runAt(`${DAY}T07:00:00`)).sentPush).toBe(0);
      expect((await runAt(`${DAY}T07:15:00`)).sentPush).toBe(1);
    });

    it('sends nothing for a reminder that is switched off', async () => {
      await person({ enabled: false }, true);

      expect(await runAt(`${DAY}T07:00:00`)).toEqual(counts());
      expect(api.push.sent).toEqual([]);
    });

    it('lets a new time fire later the same day after the old one was sent', async () => {
      const user = await person({ time: '09:00', timeZone: ATHENS }, true);
      await runAt(`${DAY}T07:00:00`);

      clock = at(`${DAY}T07:10:00`);
      await saveReminders(user, reminderSettingsOf({ time: '09:30' }));
      expect(api.push.sent).toHaveLength(1);

      expect((await runAt(`${DAY}T07:15:00`)).sentPush).toBe(0);
      expect((await runAt(`${DAY}T07:30:00`)).sentPush).toBe(1);
      expect((await runAt(`${DAY}T07:45:00`)).sentPush).toBe(0);
      expect(api.push.sent).toHaveLength(2);
    });

    it('lets a new time zone fire the same day too', async () => {
      const user = await person({ time: '09:00', timeZone: ATHENS }, true);
      await runAt(`${DAY}T07:00:00`);

      await saveReminders(user, reminderSettingsOf({ time: '09:00', timeZone: 'Europe/London' }));

      // 09:00 in London in November is 09:00 UTC.
      expect((await runAt(`${DAY}T09:00:00`)).sentPush).toBe(1);
    });

    describe('across a daylight saving change', () => {
      it('sends once on the day the clocks jump over the chosen time', async () => {
        // Athens, 2027-03-28: 03:00 jumps to 04:00 (01:00 UTC), so 03:30 does not exist that day.
        await person({ time: '03:30', timeZone: ATHENS }, true);

        expect((await runAt('2027-03-28T00:45:00')).sentPush).toBe(0);
        expect((await runAt('2027-03-28T01:00:00')).sentPush).toBe(1);
        expect((await runAt('2027-03-28T01:15:00')).sentPush).toBe(0);
        expect((await runAt('2027-03-28T02:00:00')).sentPush).toBe(0);
        expect(api.push.sent).toHaveLength(1);
      });

      it('sends once on the day the clocks go back over the chosen time', async () => {
        // Athens, 2026-10-25: 04:00 goes back to 03:00 (01:00 UTC), so 03:30 happens twice.
        await person({ time: '03:30', timeZone: ATHENS }, true);

        expect((await runAt('2026-10-25T00:15:00')).sentPush).toBe(0);
        expect((await runAt('2026-10-25T00:30:00')).sentPush).toBe(1);
        expect((await runAt('2026-10-25T01:30:00')).sentPush).toBe(0);
        expect(api.push.sent).toHaveLength(1);
      });
    });
  });

  describe('the channel', () => {
    it('is push when a device is registered, even with an email address stored', async () => {
      const subscription = pushSubscriptionOf();
      await person({}, subscription);

      expect(await runAt(`${DAY}T07:00:00`)).toEqual(counts({ considered: 1, sentPush: 1 }));

      expect(api.push.sent).toEqual([
        {
          target: {
            endpoint: subscription.endpoint,
            p256dh: subscription.keys.p256dh,
            auth: subscription.keys.auth,
          },
          message: {
            title: REMINDER_COPY[Locale.En].title,
            body: REMINDER_COPY[Locale.En].body,
            url: '/today',
          },
        },
      ]);
      expect(api.email.sent).toEqual([]);
    });

    it('is email when no device is registered, with a link to Today', async () => {
      await person({ email: 'person@example.com' });

      expect(await runAt(`${DAY}T07:00:00`)).toEqual(counts({ considered: 1, sentEmail: 1 }));

      expect(api.push.sent).toEqual([]);
      expect(api.email.sent).toHaveLength(1);
      const [message] = api.email.sent;
      expect(message).toMatchObject({
        to: 'person@example.com',
        subject: REMINDER_COPY[Locale.En].subject,
      });
      expect(message?.text).toContain(REMINDER_COPY[Locale.En].body);
      expect(message?.text).toContain(`${TEST_WEB_ORIGIN}/today`);
    });

    it('is nothing when there is neither a device nor an address, and the day is not claimed', async () => {
      const user = await person({ email: null });

      expect(await runAt(`${DAY}T07:00:00`)).toEqual(counts({ considered: 1, skipped: 1 }));

      expect(api.push.sent).toEqual([]);
      expect(api.email.sent).toEqual([]);
      expect((await reminderRowOf(api, user))?.lastSentOn).toBeNull();
    });

    it('drops a device the push service says is gone and falls back to email in the same run', async () => {
      const user = await person({ email: 'person@example.com' }, true);
      api.push.respondWith(() => PushOutcome.Gone);

      expect(await runAt(`${DAY}T07:00:00`)).toEqual(counts({ considered: 1, sentEmail: 1 }));

      expect(api.push.sent).toHaveLength(1);
      expect(api.email.sent.map((message) => message.to)).toEqual(['person@example.com']);
      expect(await reminderRowOf(api, user)).toMatchObject({
        pushEndpoint: null,
        pushP256dh: null,
        pushAuth: null,
        lastSentOn: DAY,
      });
      expect((await getReminders(user)).pushSubscribed).toBe(false);

      // The next day it is email from the start: the dead device is not asked again.
      api.push.reset();
      expect((await runAt('2026-11-09T07:00:00')).sentEmail).toBe(1);
      expect(api.push.sent).toEqual([]);
    });

    it('drops a gone device and, with no address either, sends nothing and gives the day back', async () => {
      const user = await person({ email: null }, true);
      api.push.respondWith(() => PushOutcome.Gone);

      expect(await runAt(`${DAY}T07:00:00`)).toEqual(counts({ considered: 1, failed: 1 }));

      expect(api.email.sent).toEqual([]);
      expect(await reminderRowOf(api, user)).toMatchObject({
        pushEndpoint: null,
        lastSentOn: null,
      });
    });

    it('falls back to email when the push service fails, and keeps the device', async () => {
      const user = await person({ email: 'person@example.com' }, true);
      api.push.respondWith(() => PushOutcome.Failed);

      expect(await runAt(`${DAY}T07:00:00`)).toEqual(counts({ considered: 1, sentEmail: 1 }));

      expect((await reminderRowOf(api, user))?.pushEndpoint).toBeTruthy();
    });

    it('gives the day back when every channel failed, so the next run retries it', async () => {
      const user = await person({ email: null }, true);
      api.push.respondWith(() => PushOutcome.Failed);

      expect(await runAt(`${DAY}T07:00:00`)).toEqual(counts({ considered: 1, failed: 1 }));
      expect(await reminderRowOf(api, user)).toMatchObject({ lastSentOn: null });
      expect((await reminderRowOf(api, user))?.pushEndpoint).toBeTruthy();

      api.push.respondWith();
      expect(await runAt(`${DAY}T07:15:00`)).toEqual(counts({ considered: 1, sentPush: 1 }));
      expect((await reminderRowOf(api, user))?.lastSentOn).toBe(DAY);
    });

    it('retries a failed email the same way, and sends it once', async () => {
      await person({ email: 'person@example.com' });
      api.email.respondWith(() => EmailOutcome.Failed);

      expect(await runAt(`${DAY}T07:00:00`)).toEqual(counts({ considered: 1, failed: 1 }));

      api.email.respondWith();
      expect(await runAt(`${DAY}T07:15:00`)).toEqual(counts({ considered: 1, sentEmail: 1 }));
      expect(await runAt(`${DAY}T07:30:00`)).toEqual(counts({ considered: 1, skipped: 1 }));
    });

    it('retries until the catch-up window is over, and then stops', async () => {
      await person({ email: 'person@example.com' });
      api.email.respondWith(() => EmailOutcome.Failed);
      await runAt(`${DAY}T07:00:00`);
      await runAt(`${DAY}T08:45:00`);

      // 11:00 in Athens: the window is over, so a working provider is not asked any more.
      api.email.respondWith();
      expect((await runAt(`${DAY}T09:00:00`)).sentEmail).toBe(0);
      expect(api.email.sent).toHaveLength(2);
    });

    it('speaks Greek to a person whose profile language is Greek, and English otherwise', async () => {
      const greekDevice = pushSubscriptionOf();
      const englishDevice = pushSubscriptionOf();
      const noProfileDevice = pushSubscriptionOf();
      const greekByPush = await person({}, greekDevice);
      const greekByEmail = await person({ email: 'greek-email@example.com' });
      const englishByPush = await person({}, englishDevice);
      await person({}, noProfileDevice);
      await setLanguage(greekByPush, Locale.El);
      await setLanguage(greekByEmail, Locale.El);
      await setLanguage(englishByPush, Locale.En);

      await runAt(`${DAY}T07:00:00`);

      const greek = REMINDER_COPY[Locale.El];
      const english = REMINDER_COPY[Locale.En];
      const pushTo = (device: PushSubscriptionJson) =>
        api.push.sent.find((sent) => sent.target.endpoint === device.endpoint)?.message;
      expect(pushTo(greekDevice)).toEqual({ title: greek.title, body: greek.body, url: '/today' });
      expect(pushTo(englishDevice)).toEqual({
        title: english.title,
        body: english.body,
        url: '/today',
      });
      expect(pushTo(noProfileDevice)?.title).toBe(english.title);
      expect(greek.title).toMatch(/[Α-Ωα-ω]/);
      expect(api.email.sent).toHaveLength(1);
      expect(api.email.sent[0]).toMatchObject({
        to: 'greek-email@example.com',
        subject: greek.subject,
      });
      expect(api.email.sent[0]?.text).toContain(greek.body);
      expect(api.email.sent[0]?.text).toContain(`${greek.openApp}: ${TEST_WEB_ORIGIN}/today`);
    });

    it('carries only the fixed text and a path: no score, no name, no address', async () => {
      const user = await person({ email: 'person@example.com' }, true);
      await postCheckin(user, checkinOf('2026-11-07', { sleep: 1, soreness: 5, energy: 1 }));

      await runAt(`${DAY}T07:00:00`);

      const [sent] = api.push.sent;
      expect(sent?.message).toEqual({
        title: REMINDER_COPY[Locale.En].title,
        body: REMINDER_COPY[Locale.En].body,
        url: '/today',
      });
      expect(Object.keys(sent?.message ?? {}).sort()).toEqual(['body', 'title', 'url']);
    });

    it('uses a channel only when its sender is available', async () => {
      const noPush = await startTestApi({
        databaseUrl: scratch.url,
        pushSender: unavailablePushSender,
      });
      try {
        const user = await newUser(noPush);
        await saveReminders(user, reminderSettingsOf({ email: 'person@example.com' }));
        await saveSubscription(user, pushSubscriptionOf());

        // Push is not configured here, so a stored device is not tried, and not forgotten.
        expect(await noPush.sendReminders(at(`${DAY}T07:00:00`))).toEqual(
          counts({ considered: 1, sentEmail: 1 }),
        );
        expect(noPush.push.sent).toEqual([]);
        expect(noPush.email.sent.map((message) => message.to)).toEqual(['person@example.com']);
        expect((await reminderRowOf(noPush, user))?.pushEndpoint).toBeTruthy();
      } finally {
        await noPush.close();
      }
    });
  });

  describe('a Check-in already sent for the day', () => {
    it('stops the reminder for that day only', async () => {
      const done = await person({ time: '09:00', timeZone: ATHENS, email: 'done@example.com' });
      const yesterday = await person({
        time: '09:00',
        timeZone: ATHENS,
        email: 'late@example.com',
      });
      await postCheckin(done, checkinOf(DAY));
      await postCheckin(yesterday, checkinOf('2026-11-07'));

      expect(await runAt(`${DAY}T07:00:00`)).toEqual(
        counts({ considered: 2, sentEmail: 1, skipped: 1 }),
      );

      expect(api.email.sent.map((message) => message.to)).toEqual(['late@example.com']);
      expect((await reminderRowOf(api, done))?.lastSentOn).toBeNull();
    });

    it('looks at the Check-in of the person’s local day, which can differ from the UTC day', async () => {
      // 04:00 UTC on 2026-11-09 is 20:00 on 2026-11-08 in Los Angeles.
      const done = await person({
        time: '20:00',
        timeZone: LOS_ANGELES,
        email: 'done@example.com',
      });
      const other = await person({
        time: '20:00',
        timeZone: LOS_ANGELES,
        email: 'other@example.com',
      });
      await postCheckin(done, checkinOf('2026-11-08'));
      await postCheckin(other, checkinOf('2026-11-09'));

      expect(await runAt('2026-11-09T04:00:00')).toEqual(
        counts({ considered: 2, sentEmail: 1, skipped: 1 }),
      );

      expect(api.email.sent.map((message) => message.to)).toEqual(['other@example.com']);
    });

    it('does not stop the next day’s reminder', async () => {
      const user = await person({ time: '09:00', timeZone: ATHENS, email: 'p@example.com' });
      await postCheckin(user, checkinOf(DAY));
      await runAt(`${DAY}T07:00:00`);

      expect((await runAt('2026-11-09T07:00:00')).sentEmail).toBe(1);
    });
  });

  describe('overlapping runs and failures', () => {
    it('send each reminder once when two runs overlap', async () => {
      for (let i = 0; i < 5; i += 1) await person({}, true);
      api.push.respondWith(async () => {
        await new Promise((resolve) => setTimeout(resolve, 10));
        return PushOutcome.Sent;
      });
      clock = at(`${DAY}T07:00:00`);

      const [first, second] = await Promise.all([api.sendReminders(), api.sendReminders()]);

      expect(first.sentPush + second.sentPush).toBe(5);
      expect(first.skipped + second.skipped).toBe(5);
      expect(api.push.sent).toHaveLength(5);
      expect(new Set(api.push.sent.map((sent) => sent.target.endpoint)).size).toBe(5);
    });

    it('lets one person’s failure, throw or bad data leave the others alone', async () => {
      const broken = await person(
        {},
        pushSubscriptionOf({ endpoint: 'https://fcm.googleapis.com/boom' }),
      );
      const healthy = await person({}, true);
      const badZone = await newUser(api);
      await api.db.insert(appUser).values({ id: badZone.userId });
      await api.db.insert(reminder).values({
        userId: badZone.userId,
        enabled: true,
        localTime: '09:00',
        timeZone: 'Not/A_Zone',
        email: 'zone@example.com',
      });
      api.push.respondWith((target) => {
        if (target.endpoint.endsWith('/boom')) throw new Error('connection reset');
        return PushOutcome.Sent;
      });

      const log = vi.spyOn(console, 'log').mockImplementation(() => {});

      expect(await runAt(`${DAY}T07:00:00`)).toEqual(
        counts({ considered: 3, sentPush: 1, failed: 2 }),
      );

      const lines = log.mock.calls.map(([line]) => String(line));
      log.mockRestore();
      const errors = lines
        .map((line) => JSON.parse(line))
        .filter((l) => l.event === 'reminder_error');
      expect(errors).toHaveLength(2);
      for (const entry of errors) {
        expect(Object.keys(entry).sort()).toEqual(['error_type', 'event']);
      }
      expect(lines.join('\n')).not.toContain('connection reset');

      expect((await reminderRowOf(api, healthy))?.lastSentOn).toBe(DAY);
      expect((await reminderRowOf(api, broken))?.lastSentOn).toBeNull();
      expect((await reminderRowOf(api, badZone))?.lastSentOn).toBeNull();
      expect(api.email.sent).toEqual([]);
    });
  });
});
