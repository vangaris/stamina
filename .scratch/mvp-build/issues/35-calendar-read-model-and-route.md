# 35: Calendar read model and route

**What to build:** `GET /calendar?from&to` returns one cell per day (Session, Activities, meal-day, PoorCheckin flag), computed by the server, capped at 42 days.

**Blocked by:** 34: Multi-week generator

**Status:** done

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

- [x] `GET /calendar?from&to` returns one cell per day
- [x] A range over 42 days returns a 400 with its own error code
- [x] No health values reach logs
- [x] The route has a stable RouteLabel and its allowlisted fields are in `docs/observability.md`
- [x] `GetCalendar` works offline for the current week only
- [x] **`/code-review`** run and its findings fixed (the UTC-day finding is skipped: the app counts days in UTC everywhere today, a local-day rule would be its own change)

## Notes

- Created 2026-11-20 by ticket 33 from the design in `docs/designs/calendar-first-program.md`.

- Built 2026-11-20. Domain: `buildCalendarCells`, `dayTypeFrom` (shared with `dayTargets`), `CALENDAR_MAX_DAYS`. API: `readCalendar`, `GET /calendar` (consent-gated, `ApiErrorCode.CalendarRangeTooLarge`). Contracts: `calendarSchema`, `ApiPath.Calendar`, `ApiClient.getCalendar`. App-core: `GetCalendar`, `keepCalendarDays`, `serveCalendarRange`, plan-cache `saveCalendar`/`readCalendar` (same key-value table, no version bump), and the fake API's `getCalendar`.
- Deviations from the design: the cell has no separate meal-day summary (the meals use the same day type, so `dayType` is it) and no `cancelled` or sport `kind` on activities (cancel arrives with Events, ticket 40). "The route has a stable RouteLabel" is the route pattern `/calendar`, which the request log already records (`RouteLabel` only holds `unmatched`). Offline keeps seven days from today, not the program week, since Program weeks start on any weekday.
- Not in the cells yet: recurring play days that were never logged (not stored).
- `test/activity.test.ts` "plans nothing before the Program starts" still fails on `main`; unrelated.
