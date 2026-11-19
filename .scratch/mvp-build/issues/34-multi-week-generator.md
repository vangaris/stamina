# 34: Multi-week generator

**What to build:** Stamina stores the next 4 weeks of Sessions, rules-only, so the Calendar has a Program to show. A top-up keeps 4 weeks ahead.

**Blocked by:** none

**Status:** done

**Phase:** A (owner-only; nothing here needs a payment method)

**Roadmap week:** after 32 (Calendar epic)

## Why

Part of the Calendar epic. The full file list, interfaces and rationale are in `docs/designs/calendar-first-program.md`, section "Ticket 34: Multi-week generator". Read it, the "Technical Plan" and the glossary terms added in ticket 33 before writing code.

## Scope

See the design section above. It is the single source for the files to create or change; this ticket does not copy it.

## Rules that apply

- Rules own the numbers; the AI only phrases or picks Option IDs. Health data stays out of logs, error reports, analytics and AI prompts.
- Every string exists in EN and EL, in wellness wording.
- Nothing here needs a payment method; the flow works with `AI_PROVIDER` unset.
- No migration expected; if one is needed it needs Vang's sign-off.

## To do (agent)

- [x] A new Program stores 4 weeks of Sessions, rules-only
- [x] Running the generator twice creates no duplicates
- [x] Weeks that cross a Block boundary create Block N+1 with the Emphasis `start-block-week.ts` chooses today
- [x] `readProgram` still returns the current week (the week containing today) and `readProgramWeeks(from, to)` returns stored weeks
- [x] A later Block hides the weeks of an earlier Block that start on or after it (a repeated week or restarted Block); regenerating unstarted weeks after a profile, Screening or stop-flag change moved to ticket 47
- [x] Started and past weeks are never changed
- [x] Every caller of the current week is Modified or recorded as unchanged and verified
- [x] **`/code-review`** run and its findings fixed (one finding skipped: top-up runs inside the finish transaction, so a bug in it would roll the finish back; kept so the finish and the top-up stay one unit, to revisit if top-up ever fails in practice)

## Notes

- Created 2026-11-20 by ticket 33 from the design in `docs/designs/calendar-first-program.md`.

- Built 2026-11-20. Domain: `generateWeeksAhead`, `currentWeekStart`, `emphasis` on `GenerateWeekInput`, `WEEKS_AHEAD` (4, counting the current week) and `TOP_UP_BELOW_WEEKS` (3). API: `readStoredWeeks` (also hides an earlier Block's weeks that a later Block replaces), `readCurrentWeek` and `readProgram` now take today's UTC day, `readProgramWeeks`, `generateAhead`, `insertWeekSessions` (shared with `storeWeek`), and `POST /program/top-up`. Top-up also runs when a Program is made and when a Session is finished. No migration: the existing unique keys make storing idempotent.
- Callers of the current week, checked: modified for today's day: `accept-adaptation.ts`, `read-adaptation-context.ts`, `create-program.ts`, `routes/program-routes.ts`, `safety/export-user-data.ts` (now takes `now`) and `routes/export-routes.ts`; unchanged and verified: `read-adaptation-sessions.ts` (takes the week's rows), `read-program-history.ts` (reads every row), `user-export-schema.ts`, `program-schema.ts` (only the top-up response is added), and the app-core `get-program` handler and its cache (same response shape, so the cache holds the current week).
- Deviations from the design: `store-week.ts` still makes the first Block and `generateAhead` makes later ones, so it takes no Block argument; `start-block-week.ts` is unchanged (a later Block hides old weeks on read instead of sharing code). The client call to `POST /program/top-up` when the app opens is not wired yet; ticket 35 and 36 add it with the Calendar.
- `test/activity.test.ts` "plans nothing before the Program starts" already fails on `main` (expects week start 2026-10-30, gets 2026-11-05); not caused by this ticket and not fixed here.
