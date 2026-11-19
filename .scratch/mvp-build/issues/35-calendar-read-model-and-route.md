# 35: Calendar read model and route

**What to build:** `GET /calendar?from&to` returns one cell per day (Session, Activities, meal-day, PoorCheckin flag), computed by the server, capped at 42 days.

**Blocked by:** 34: Multi-week generator

**Status:** ready-for-agent

**Phase:** A (owner-only; nothing here needs a payment method)

**Roadmap week:** after 32 (Calendar epic)

## Why

Part of the Calendar epic. The full file list, interfaces and rationale are in `docs/designs/calendar-first-program.md`, section "Ticket 35: Calendar read model and route". Read it, the "Technical Plan" and the glossary terms added in ticket 33 before writing code.

## Scope

See the design section above. It is the single source for the files to create or change; this ticket does not copy it.

## Rules that apply

- Rules own the numbers; the AI only phrases or picks Option IDs. Health data stays out of logs, error reports, analytics and AI prompts.
- Every string exists in EN and EL, in wellness wording.
- Nothing here needs a payment method; the flow works with `AI_PROVIDER` unset.
- No safety-critical path is touched beyond the usual review.

## To do (agent)

- [ ] `GET /calendar?from&to` returns one cell per day
- [ ] A range over 42 days returns a 400 with its own error code
- [ ] No health values reach logs
- [ ] The route has a stable RouteLabel and its allowlisted fields are in `docs/observability.md`
- [ ] `GetCalendar` works offline for the current week only
- [ ] **`/code-review`** run and its findings fixed

## Notes

- Created 2026-11-20 by ticket 33 from the design in `docs/designs/calendar-first-program.md`.
