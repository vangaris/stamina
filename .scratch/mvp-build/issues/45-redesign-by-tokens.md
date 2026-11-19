# 45: Redesign by tokens

**What to build:** Restyle the app through tokens, using ideas from the Runna study, in increments (Today and Week first, then Month).

**Blocked by:** 37: Remove the Session slider and merge Today

**Status:** ready-for-agent

**Phase:** A (owner-only; nothing here needs a payment method)

**Roadmap week:** after 32 (Calendar epic)

## Why

Part of the Calendar epic. The full file list, interfaces and rationale are in `docs/designs/calendar-first-program.md`, section "Ticket 45: Redesign by tokens". Read it, the "Technical Plan" and the glossary terms added in ticket 33 before writing code.

## Scope

See the design section above. It is the single source for the files to create or change; this ticket does not copy it.

## Rules that apply

- Rules own the numbers; the AI only phrases or picks Option IDs. Health data stays out of logs, error reports, analytics and AI prompts.
- Every string exists in EN and EL, in wellness wording.
- Nothing here needs a payment method; the flow works with `AI_PROVIDER` unset.
- No safety-critical path is touched beyond the usual review.

## To do (agent)

- [ ] The new tokens apply to Today and Week, then Month
- [ ] Approved Greek copy and safety wording are unchanged
- [ ] Visual baselines are rebuilt
- [ ] **`/code-review`** run and its findings fixed

## Notes

- Created 2026-11-20 by ticket 33 from the design in `docs/designs/calendar-first-program.md`.
