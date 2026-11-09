import { ApiPath, HttpMethod, HttpStatus } from '@stamina/contracts';
import { MS_PER_DAY } from '@stamina/domain';
import { Locale } from '@stamina/i18n';
import { eq } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { appUser } from '../src/db/schema.ts';
import {
  INACTIVITY_LIMIT_MONTHS,
  INACTIVITY_WARNING_DAYS,
  sweepInactiveAccounts,
  type InactivitySweepResult,
} from '../src/inactivity/index.ts';
import { EmailOutcome, unavailableEmailSender } from '../src/reminders/index.ts';
import { seedEveryUserTable, startDataRightsApi } from './support/data-rights-fixtures.ts';
import { createFakeAccountEmails } from './support/fake-account-email-source.ts';
import { issueInvite, validSubmission } from './support/profile-fixtures.ts';
import { newUser, type FixtureUser } from './support/safety-fixtures.ts';
import { TEST_WEB_ORIGIN } from './support/test-api.ts';
import { countUserRows } from './support/user-data-tables.ts';

/** The instant of the first sweep. */
const NOW = new Date('2028-12-15T10:00:00.000Z');
const daysAfter = (from: Date, days: number) => new Date(from.getTime() + days * MS_PER_DAY);
const monthsBefore = (from: Date, months: number) => {
  const date = new Date(from);
  date.setUTCMonth(date.getUTCMonth() - months);
  return date;
};
/** Inactive for the limit minus the warning window and 10 days more: due a warning. */
const DUE_FOR_WARNING = daysAfter(
  monthsBefore(NOW, INACTIVITY_LIMIT_MONTHS),
  INACTIVITY_WARNING_DAYS - 10,
);
/** Inactive for 22 months: not due. */
const STILL_ACTIVE = monthsBefore(NOW, INACTIVITY_LIMIT_MONTHS - 2);

const counts = (overrides: Partial<InactivitySweepResult> = {}): InactivitySweepResult => ({
  warned: 0,
  noAddress: 0,
  failed: 0,
  deleted: 0,
  ...overrides,
});

describe('inactive accounts', () => {
  let rig: Awaited<ReturnType<typeof startDataRightsApi>>;
  const accounts = createFakeAccountEmails();
  beforeAll(async () => {
    rig = await startDataRightsApi();
  });
  afterAll(() => rig.close());

  const api = () => rig.api;
  const rowOf = async (userId: string) =>
    (await api().db.select().from(appUser).where(eq(appUser.id, userId)))[0];
  const sweepAt = (now: Date, emailSender = api().email.sender) =>
    sweepInactiveAccounts(api().db, {
      emailSource: accounts.source,
      emailSender,
      now,
      webOrigin: TEST_WEB_ORIGIN,
    });

  /** A person with an account that was last active at `lastActiveAt` and has a sign-in address (unless `email` is null). */
  const accountActiveAt = async (
    lastActiveAt: Date,
    {
      email = `${crypto.randomUUID()}@example.com`,
      locale,
    }: { email?: string | null; locale?: Locale } = {},
  ) => {
    const user = await newUser(api());
    if (locale !== undefined) {
      const saved = await user.call(
        HttpMethod.Post,
        ApiPath.Profile,
        validSubmission({ locale, inviteCode: await issueInvite(api().db) }),
      );
      expect(saved.status).toBe(HttpStatus.Ok);
    } else {
      await user.call(HttpMethod.Get, ApiPath.Me);
    }
    await api().db.update(appUser).set({ lastActiveAt }).where(eq(appUser.id, user.userId));
    if (email !== null) accounts.set(user.userId, email);
    return { user, email };
  };
  const warnedAtOf = async (user: FixtureUser) => (await rowOf(user.userId))?.inactivityWarnedAt;
  const mailsTo = (email: string | null) =>
    api().email.sent.filter((message) => message.to === email);

  describe('GET /me notes that the person is active', () => {
    const me = (user: FixtureUser) => user.call(HttpMethod.Get, ApiPath.Me);

    it('records the day, at most once a day', async () => {
      const { user } = await accountActiveAt(new Date('2026-01-01T00:00:00Z'));
      rig.setClock(new Date('2026-11-05T10:00:00Z'));

      await me(user);
      const first = (await rowOf(user.userId))!.lastActiveAt;
      rig.setClock(new Date('2026-11-05T20:00:00Z'));
      await me(user);
      const sameDay = (await rowOf(user.userId))!.lastActiveAt;
      rig.setClock(new Date('2026-11-06T10:01:00Z'));
      await me(user);
      const nextDay = (await rowOf(user.userId))!.lastActiveAt;

      expect(first).toEqual(new Date('2026-11-05T10:00:00Z'));
      expect(sameDay).toEqual(first);
      expect(nextDay).toEqual(new Date('2026-11-06T10:01:00Z'));
    });

    it('cancels a pending warning', async () => {
      const { user } = await accountActiveAt(DUE_FOR_WARNING);
      await sweepAt(NOW);
      expect(await warnedAtOf(user)).toEqual(NOW);

      rig.setClock(NOW);
      await me(user);

      expect(await warnedAtOf(user)).toBeNull();
      expect((await rowOf(user.userId))!.lastActiveAt).toEqual(NOW);
    });

    it('does not touch a failed sign-in', async () => {
      const { user } = await accountActiveAt(DUE_FOR_WARNING);

      await user.call(HttpMethod.Get, ApiPath.Me, undefined, false);

      expect((await rowOf(user.userId))!.lastActiveAt).toEqual(DUE_FOR_WARNING);
    });
  });

  describe('the warning', () => {
    it('goes to the sign-in address once, in the person’s language, with the deletion date and how to keep the account', async () => {
      const { user, email } = await accountActiveAt(DUE_FOR_WARNING);
      api().email.reset();

      const first = await sweepAt(NOW);
      const second = await sweepAt(daysAfter(NOW, 1));

      expect(first.warned).toBeGreaterThanOrEqual(1);
      expect(second.warned).toBe(0);
      const mails = mailsTo(email);
      expect(mails).toHaveLength(1);
      const [mail] = mails;
      expect(mail!.subject).toContain('14 January 2029');
      expect(mail!.text).toContain('14 January 2029');
      expect(mail!.text).toContain(`${INACTIVITY_LIMIT_MONTHS} months`);
      expect(mail!.text).toContain('just open Stamina');
      expect(mail!.text).toContain(`Open Stamina: ${TEST_WEB_ORIGIN}`);
      expect(await warnedAtOf(user)).toEqual(NOW);
    });

    it('is in Greek for a person whose profile is', async () => {
      const { email } = await accountActiveAt(DUE_FOR_WARNING, { locale: Locale.El });
      api().email.reset();

      await sweepAt(NOW);

      const [mail] = mailsTo(email);
      expect(mail!.subject).toBe(
        'Ο λογαριασμός σου στο Stamina θα διαγραφεί στις 14 Ιανουαρίου 2029',
      );
      expect(mail!.text).toContain('Άνοιξε το Stamina');
    });

    it('carries nothing about the person but the date', async () => {
      const { email } = await accountActiveAt(DUE_FOR_WARNING);
      api().email.reset();

      await sweepAt(NOW);

      const [mail] = mailsTo(email);
      expect(mail!.text).not.toContain(email!);
    });

    it('is not sent to someone still active, and not before the window', async () => {
      const { user, email } = await accountActiveAt(STILL_ACTIVE);
      api().email.reset();

      await sweepAt(NOW);

      expect(mailsTo(email)).toEqual([]);
      expect(await warnedAtOf(user)).toBeNull();
    });

    it('is retried by the next run when the send fails, and stamped only once it went out', async () => {
      const { user, email } = await accountActiveAt(DUE_FOR_WARNING);
      api().email.reset();
      api().email.respondWith(() => EmailOutcome.Failed);

      const failed = await sweepAt(NOW);
      expect(failed.failed).toBeGreaterThanOrEqual(1);
      expect(await warnedAtOf(user)).toBeNull();
      api().email.respondWith();
      const retried = await sweepAt(daysAfter(NOW, 1));

      expect(retried.warned).toBeGreaterThanOrEqual(1);
      expect(await warnedAtOf(user)).toEqual(daysAfter(NOW, 1));
      expect(mailsTo(email)).toHaveLength(2);
    });

    it('survives a send that throws, and goes on with the others', async () => {
      const broken = await accountActiveAt(DUE_FOR_WARNING);
      const fine = await accountActiveAt(DUE_FOR_WARNING);
      api().email.reset();
      api().email.respondWith((message) => {
        if (message.to === broken.email) throw new Error(`boom ${message.to}`);
        return EmailOutcome.Sent;
      });

      await sweepAt(NOW);

      expect(await warnedAtOf(broken.user)).toBeNull();
      expect(await warnedAtOf(fine.user)).toEqual(NOW);
      api().email.respondWith();
    });

    it('is not stamped without a sign-in address, and goes out once there is one', async () => {
      const { user, email } = await accountActiveAt(DUE_FOR_WARNING, { email: null });
      api().email.reset();

      const first = await sweepAt(NOW);
      expect(first.noAddress).toBeGreaterThanOrEqual(1);
      expect(await warnedAtOf(user)).toBeNull();
      accounts.set(user.userId, 'late@example.com');
      const second = await sweepAt(daysAfter(NOW, 1));

      expect(second.warned).toBeGreaterThanOrEqual(1);
      expect(email).toBeNull();
      expect(mailsTo('late@example.com')).toHaveLength(1);
      expect(await warnedAtOf(user)).toEqual(daysAfter(NOW, 1));
    });

    it('is not sent, and so nobody is deleted, without an email channel', async () => {
      const { user } = await accountActiveAt(DUE_FOR_WARNING);

      const result = await sweepAt(NOW, unavailableEmailSender);
      await sweepAt(daysAfter(NOW, 400), unavailableEmailSender);

      expect(result.failed).toBeGreaterThanOrEqual(1);
      expect(result.warned).toBe(0);
      expect(await rowOf(user.userId)).toBeDefined();
      expect(await warnedAtOf(user)).toBeNull();
    });
  });

  describe('the deletion', () => {
    it('waits the full warning window, then removes the account with every row it owns', async () => {
      const user = await seedEveryUserTable(api(), rig.setClock);
      accounts.set(user.userId, `${crypto.randomUUID()}@example.com`);
      await api()
        .db.update(appUser)
        .set({ lastActiveAt: DUE_FOR_WARNING })
        .where(eq(appUser.id, user.userId));
      await sweepAt(NOW);
      expect(await warnedAtOf(user)).toEqual(NOW);
      const before = await countUserRows(api().db, user.userId);
      expect(Object.values(before).every((count) => count > 0)).toBe(true);

      const early = await sweepAt(new Date(daysAfter(NOW, INACTIVITY_WARNING_DAYS).getTime() - 1));
      expect(early.deleted).toBe(0);
      expect(await rowOf(user.userId)).toBeDefined();

      const due = await sweepAt(daysAfter(NOW, INACTIVITY_WARNING_DAYS));

      expect(due.deleted).toBeGreaterThanOrEqual(1);
      const after = await countUserRows(api().db, user.userId);
      expect(Object.values(after).every((count) => count === 0)).toBe(true);
    });

    it('spares a person who came back after the warning, and does not warn them again until they are inactive again', async () => {
      const { user, email } = await accountActiveAt(DUE_FOR_WARNING);
      api().email.reset();
      await sweepAt(NOW);
      rig.setClock(daysAfter(NOW, 10));
      await user.call(HttpMethod.Get, ApiPath.Me);

      await sweepAt(daysAfter(NOW, 60));

      expect(await rowOf(user.userId)).toBeDefined();
      expect(await warnedAtOf(user)).toBeNull();
      expect(mailsTo(email)).toHaveLength(1);
    });

    it('never deletes an account that was not warned, however long it has been inactive', async () => {
      const unreachable = await accountActiveAt(monthsBefore(NOW, 60), { email: null });
      api().email.reset();

      await sweepAt(NOW);
      await sweepAt(daysAfter(NOW, 365));

      expect(await rowOf(unreachable.user.userId)).toBeDefined();
      expect(await warnedAtOf(unreachable.user)).toBeNull();
    });

    it('leaves accounts that are still active alone', async () => {
      const { user } = await accountActiveAt(STILL_ACTIVE);

      await sweepAt(NOW);

      expect(await rowOf(user.userId)).toBeDefined();
    });

    it('answers with counts and nothing else', async () => {
      const result = await sweepAt(NOW);

      expect(Object.keys(result).sort()).toEqual(Object.keys(counts()).sort());
    });
  });
});
