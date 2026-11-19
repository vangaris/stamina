# 34: Multi-week generator

**What to build:** Stamina stores the next 4 weeks of Sessions, rules-only, so the Calendar has a Program to show. A top-up keeps 4 weeks ahead.

**Blocked by:** none

**Status:** ready-for-agent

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

- [ ] A new Program stores 4 weeks of Sessions, rules-only
- [ ] Running the generator twice creates no duplicates
- [ ] Weeks that cross a Block boundary create Block N+1 with the Emphasis `start-block-week.ts` chooses today
- [ ] `readProgram` still returns the current week (the week containing today) and `readProgramWeeks(from, to)` returns stored weeks
- [ ] Unstarted future weeks are regenerated when the profile, Screening or a stop flag changes
- [ ] Started and past weeks are never changed
- [ ] Every caller of the current week is Modified or recorded as unchanged and verified
- [ ] **`/code-review`** run and its findings fixed

## Notes

- Created 2026-11-20 by ticket 33 from the design in `docs/designs/calendar-first-program.md`.
