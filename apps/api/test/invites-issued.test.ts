import {
  ApiPath,
  HttpMethod,
  HttpStatus,
  inviteCheckResponseSchema,
  userExportSchema,
} from '@stamina/contracts';
import {
  ConsentPurpose,
  INVITES_PER_ACTIVE_USER,
  INVITE_CODE_ALPHABET,
  INVITE_CODE_LENGTH,
  SessionFocus,
} from '@stamina/domain';
import { eq } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { invite } from '../src/db/schema.ts';
import { ApiErrorCode } from '../src/enums/api-error-code.ts';
import { withUser } from '../src/db/with-user.ts';
import { generateInviteCode } from '../src/invites/generate-invite-code.ts';
import {
  activeByActivity,
  activeByCheckin,
  codesOf,
  getInvites,
  onboardedUser,
} from './support/feedback-fixtures.ts';
import { startDataRightsApi } from './support/data-rights-fixtures.ts';
import { mainExerciseOf, logSets, postFinish, sessionsOf } from './support/session-fixtures.ts';
import { PROGRAM_NOW, padelPersona, programUser } from './support/program-fixtures.ts';
import { issueInvite, validSubmission } from './support/profile-fixtures.ts';
import { PG_INSUFFICIENT_PRIVILEGE, newUser, type FixtureUser } from './support/safety-fixtures.ts';

const TODAY = PROGRAM_NOW.toISOString().slice(0, 10);

describe('GET /invites', () => {
  let rig: Awaited<ReturnType<typeof startDataRightsApi>>;
  beforeAll(async () => {
    rig = await startDataRightsApi();
  });
  afterAll(() => rig.close());
  const api = () => rig.api;

  const issuedBy = (user: FixtureUser) =>
    api().db.select().from(invite).where(eq(invite.issuer, user.userId));
  const isOpen = async (code: string) =>
    inviteCheckResponseSchema.parse(
      await (
        await fetch(`${api().baseUrl}${ApiPath.Invites}/check`, {
          method: HttpMethod.Post,
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ code }),
        })
      ).json(),
    ).valid;

  it('answers 401 without a token', async () => {
    const user = await newUser(api());

    expect((await user.call(HttpMethod.Get, ApiPath.Invites, undefined, false)).status).toBe(401);
  });

  describe('who can have codes', () => {
    it('is not eligible without a profile, and nothing is issued', async () => {
      const user = await newUser(api());

      expect(await getInvites(user)).toEqual({ eligible: false });
      expect(await issuedBy(user)).toEqual([]);
    });

    it('is not eligible with a profile but nothing logged yet', async () => {
      const user = await onboardedUser(api());

      expect(await getInvites(user)).toEqual({ eligible: false });
      expect(await issuedBy(user)).toEqual([]);
    });

    it('is eligible after a Check-in', async () => {
      const user = await activeByCheckin(api(), TODAY);

      expect((await getInvites(user)).eligible).toBe(true);
    });

    it('is eligible after an Activity', async () => {
      const user = await activeByActivity(api(), TODAY);

      expect((await getInvites(user)).eligible).toBe(true);
    });

    it('is eligible after finishing a Session', async () => {
      rig.setClock(PROGRAM_NOW);
      const user = await programUser(api(), { submission: padelPersona() });
      expect(await getInvites(user)).toEqual({ eligible: false });
      const { details } = await sessionsOf(user);
      const upper = details.find(({ focus }) => focus === SessionFocus.Upper)!;
      await logSets(user, upper.id, mainExerciseOf(upper).exerciseId, {
        weightKg: 40,
        reps: 8,
        rpes: [7],
      });
      await postFinish(user, upper.id, { id: crypto.randomUUID(), rpe: 6 });

      expect((await getInvites(user)).eligible).toBe(true);
    });
  });

  describe('after the health-data consent is withdrawn', () => {
    it('answers 403 consent_required, like the other health routes, and reads and issues nothing', async () => {
      const user = await activeByCheckin(api(), TODAY);
      const codes = codesOf(await getInvites(user));
      const withdrawn = await user.call(HttpMethod.Post, ApiPath.ConsentWithdraw, {
        purpose: ConsentPurpose.HealthData,
      });
      expect(withdrawn.status).toBe(HttpStatus.Ok);
      await api().db.delete(invite).where(eq(invite.code, codes[0]!));

      const response = await user.call(HttpMethod.Get, ApiPath.Invites);

      expect(response.status).toBe(HttpStatus.Forbidden);
      expect(await response.json()).toEqual({ error: ApiErrorCode.ConsentRequired });
      expect(await issuedBy(user)).toHaveLength(INVITES_PER_ACTIVE_USER - 1);
    });

    it('leaves the public code check open', async () => {
      const user = await activeByCheckin(api(), TODAY);
      await user.call(HttpMethod.Post, ApiPath.ConsentWithdraw, {
        purpose: ConsentPurpose.HealthData,
      });
      const open = await issueInvite(api().db);

      expect(await isOpen(open)).toBe(true);
    });
  });

  describe('the codes', () => {
    it('issues the cap on the first read, in the invite alphabet, each open for a newcomer to use', async () => {
      const user = await activeByCheckin(api(), TODAY);

      const codes = codesOf(await getInvites(user));

      expect(codes).toHaveLength(INVITES_PER_ACTIVE_USER);
      expect(new Set(codes).size).toBe(INVITES_PER_ACTIVE_USER);
      for (const code of codes) {
        expect(code).toHaveLength(INVITE_CODE_LENGTH);
        expect([...code].every((char) => INVITE_CODE_ALPHABET.includes(char))).toBe(true);
        expect(await isOpen(code)).toBe(true);
      }
      expect((await issuedBy(user)).map((row) => row.issuer)).toEqual(
        Array(INVITES_PER_ACTIVE_USER).fill(user.userId),
      );
    });

    it('answers the same codes on a later read and issues nothing more', async () => {
      const user = await activeByCheckin(api(), TODAY);
      const first = await getInvites(user);

      expect(await getInvites(user)).toEqual(first);
      expect(await issuedBy(user)).toHaveLength(INVITES_PER_ACTIVE_USER);
    });

    it('never exceeds the cap when tabs read at the same time', async () => {
      const user = await activeByCheckin(api(), TODAY);

      const answers = await Promise.all(Array.from({ length: 8 }, () => getInvites(user)));

      expect(await issuedBy(user)).toHaveLength(INVITES_PER_ACTIVE_USER);
      for (const answer of answers) {
        expect(codesOf(answer).sort()).toEqual(codesOf(answers[0]!).sort());
      }
    });

    it('tops up the codes that are missing', async () => {
      const user = await activeByCheckin(api(), TODAY);
      const [kept] = codesOf(await getInvites(user));
      await api().db.delete(invite).where(eq(invite.issuer, user.userId));
      await api().db.insert(invite).values({ code: kept!, issuer: user.userId });

      const codes = codesOf(await getInvites(user));

      expect(codes).toHaveLength(INVITES_PER_ACTIVE_USER);
      expect(codes).toContain(kept);
    });
  });

  describe('redemption', () => {
    it('shows the issuer that a code was used, and nothing about who used it, without issuing another', async () => {
      const issuer = await activeByCheckin(api(), TODAY);
      const [used, ...unused] = codesOf(await getInvites(issuer));
      const newcomer = await newUser(api());
      const saved = await newcomer.call(
        HttpMethod.Post,
        ApiPath.Profile,
        validSubmission({ inviteCode: used! }),
      );
      expect(saved.status).toBe(200);

      const response = await issuer.call(HttpMethod.Get, ApiPath.Invites);
      const text = await response.text();
      const answer = JSON.parse(text) as { invites: { code: string; redeemed: boolean }[] };

      expect(answer.invites.map(({ code, redeemed }) => [code, redeemed]).sort()).toEqual(
        [[used, true], ...unused.map((code) => [code, false])].sort(),
      );
      expect(Object.keys(answer.invites[0]!).sort()).toEqual(['code', 'redeemed']);
      expect(text).not.toContain(newcomer.userId);
      expect(await issuedBy(issuer)).toHaveLength(INVITES_PER_ACTIVE_USER);
      expect(await isOpen(used!)).toBe(false);
    });

    it('does not renew the codes, even once all are used', async () => {
      const issuer = await activeByCheckin(api(), TODAY);
      const codes = codesOf(await getInvites(issuer));
      for (const code of codes) {
        const newcomer = await newUser(api());
        const saved = await newcomer.call(
          HttpMethod.Post,
          ApiPath.Profile,
          validSubmission({ inviteCode: code }),
        );
        expect(saved.status).toBe(200);
      }

      const answer = await getInvites(issuer);

      expect(answer.eligible && answer.invites.every(({ redeemed }) => redeemed)).toBe(true);
      expect(codesOf(answer).sort()).toEqual([...codes].sort());
      expect(await issuedBy(issuer)).toHaveLength(INVITES_PER_ACTIVE_USER);
    });
  });

  describe('privacy', () => {
    it('never shows one person’s codes to another', async () => {
      const first = await activeByCheckin(api(), TODAY);
      const second = await activeByCheckin(api(), TODAY);

      const theirs = codesOf(await getInvites(first));
      const mine = codesOf(await getInvites(second));

      expect(mine.filter((code) => theirs.includes(code))).toEqual([]);
    });

    it('hides a used code and its link to the person who used it from everyone else', async () => {
      const issuer = await activeByCheckin(api(), TODAY);
      const [used] = codesOf(await getInvites(issuer));
      const newcomer = await newUser(api());
      await newcomer.call(HttpMethod.Post, ApiPath.Profile, validSubmission({ inviteCode: used! }));
      const stranger = await newUser(api());

      const seenByStranger = await withUser(api().db, stranger.userId, (tx) =>
        tx.select({ code: invite.code }).from(invite).where(eq(invite.code, used!)),
      );
      const seenByIssuer = await withUser(api().db, issuer.userId, (tx) =>
        tx.select({ code: invite.code }).from(invite).where(eq(invite.code, used!)),
      );

      expect(seenByStranger).toEqual([]);
      expect(seenByIssuer).toEqual([{ code: used }]);
    });

    it('lets the app role issue only its own codes, unredeemed, and never change or delete one', async () => {
      const user = await activeByCheckin(api(), TODAY);
      const stranger = await newUser(api());
      const [code] = codesOf(await getInvites(user));

      const inserts = [
        { code: generateInviteCode(), issuer: user.userId },
        { code: generateInviteCode(), issuer: null },
        {
          code: generateInviteCode(),
          issuer: stranger.userId,
          redeemedBy: stranger.userId,
          redeemedAt: new Date(),
        },
      ];
      for (const row of inserts) {
        await expect(
          withUser(api().db, stranger.userId, (tx) => tx.insert(invite).values(row)),
        ).rejects.toMatchObject({ cause: { code: PG_INSUFFICIENT_PRIVILEGE } });
      }
      await expect(
        withUser(api().db, user.userId, (tx) => tx.delete(invite).where(eq(invite.code, code!))),
      ).rejects.toMatchObject({ cause: { code: PG_INSUFFICIENT_PRIVILEGE } });
    });

    it('is part of the export (code, used or not, when), and the codes outlive the account unlinked', async () => {
      const user = await activeByCheckin(api(), TODAY);
      const codes = codesOf(await getInvites(user));
      const open = await issueInvite(api().db);

      const exported = userExportSchema.parse(
        await (await user.call(HttpMethod.Get, ApiPath.MeExport)).json(),
      );

      expect(exported.invitesIssued.map(({ code }) => code).sort()).toEqual([...codes].sort());
      expect(exported.invitesIssued.every(({ redeemed }) => !redeemed)).toBe(true);
      expect(exported.invitesIssued.map(({ code }) => code)).not.toContain(open);

      expect((await user.call(HttpMethod.Delete, ApiPath.Me)).status).toBe(204);
      expect(await issuedBy(user)).toEqual([]);
    });
  });
});
