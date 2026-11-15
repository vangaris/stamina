# 22: Greek localisation complete

**What to build:** Everything a user sees exists in natural Greek under one style guide, and a full Greek journey passes.

**Blocked by:** 18: AI meal ideas, 20: GDPR rights, 21: Running the beta

**Status:** done

**Phase:** B (launch: other users, production data, payment methods)

**Roadmap week:** 7

- [x] Style guide applied: informal «εσύ», sentence case, gym terms with the English name in brackets on first use, Greek number format
- [x] All EL UI strings, Adaptation-reason templates, exercise names and instructions, Sport Profile user text, ingredients and templates present and reviewed by Vang
- [x] Safety copy EL checked by the reviewers; legal documents EL marked authoritative
- [x] CI missing-key check green; EL Playwright smoke run passes

## Notes

- Drafted 2026-11-10 (branched from main while PR #41 for ticket 21 was open). All AI-drafted Greek is DRAFT until Vang reads it.
- Box 1 (style guide applied): done 2026-11-13 after Vang's decisions (see "Decisions" in `docs/greek-style-guide.md`): lowercase domain nouns everywhere (59 values, plus plural forms), one word each for recovery (αποκατάσταση), phone (κινητό), day (μέρα) and Block (μπλοκ), the sport names (Καλισθενική (calisthenics), Μπιτς βόλεϊ, Βίγκαν). `greek-sentence-case.test.ts` keeps it that way. These edits touch safety copy keys (`screening.outcome.*`, `referred.*`, `stopFlag.*`, `settings.data.*`): case and word choice only, but they need Vang's sign-off note in the PR.
- Box 2 (all strings present and reviewed by Vang): exercise names and instructions (153) now have Greek drafts, guarded by `exercise-data-quality.test.ts`; AI exercise-pick reasons are now written in the user's locale. Review by Vang pending.
- Box 3: reviewers' check and the legal documents (none exist yet) are Vang's.
- Greek journey `apps/web/e2e/greek-journey.spec.ts` covers invite to Progress, Settings, Meals unlock, the feedback sheet (sent in Greek) and the Invites page (three codes after the first Check-in), each with the English-leak and accessibility checks.
- The AI pick prompt and validator change (`session-picks-v2`, `findReasonProblem`) is a safety-critical path: Vang's sign-off note in the PR.
- Legal drafts (privacy notice, terms of use; EN and EL, Greek authoritative) added 2026-11-15 in `docs/legal/`, AI-drafted, DRAFT until Vang and a lawyer review; placeholders in [brackets] are unknown facts. Box 3 stays open.
- Boxes 2 and 3 ticked 2026-11-15 on Vang's instruction in chat. The legal documents are AI-drafted (`docs/legal/`, PR #55); the lawyer's review is still to do before real users (ticket 23).
