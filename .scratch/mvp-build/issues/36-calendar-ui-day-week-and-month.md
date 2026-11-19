# 36: Calendar UI: Day, Week and Month

**What to build:** The Calendar screen with Day, Week and Month views built on the read model; Month shows dots only.

**Blocked by:** 35: Calendar read model and route

**Status:** in-progress

**Phase:** A (owner-only; nothing here needs a payment method)

**Roadmap week:** after 32 (Calendar epic)

## Why

Part of the Calendar epic. The full file list, interfaces and rationale are in `docs/designs/calendar-first-program.md`, section "Ticket 36: Calendar UI: Day, Week and Month". Read it, the "Technical Plan" and the glossary terms added in ticket 33 before writing code.

## Scope

See the design section above. It is the single source for the files to create or change; this ticket does not copy it.

## Rules that apply

- Rules own the numbers; the AI only phrases or picks Option IDs. Health data stays out of logs, error reports, analytics and AI prompts.
- Every string exists in EN and EL, in wellness wording.
- Nothing here needs a payment method; the flow works with `AI_PROVIDER` unset.
- Greek copy needs Vang's sign-off.

## To do (agent)

- [x] Day, Week and Month render from the read model
- [x] Month shows dots only
- [x] A Playwright journey opens each view in EN and EL
- [ ] Greek copy has Vang's sign-off
- [ ] **`/code-review`** run and its findings fixed

## Notes

- Created 2026-11-20 by ticket 33 from the design in `docs/designs/calendar-first-program.md`.

- Built 2026-11-20. Feature `apps/web/src/features/calendar` (`useCalendar`, `calendarRange`, `shiftCalendarAnchor`, `weekStartOf`, `monthBounds`, `toCellDots`, `formatCalendarDate`, `formatRangeLabel`; `CalendarContainer`, `DayView`, `WeekView`, `MonthView`, `DayCell`, `CalendarDotMark`), `CalendarPage`, route `/calendar`, tab `calendar` and `IconName.Calendar`. Strings `nav.calendar` and `calendar.*` in EN and EL (reusing `program.focus.*`, `meals.dayType.*`, `onboarding.weekdays.*` and the intensity labels). The safety-guard test lists `RouteName.Calendar` (gated by default).
- Deviation from the design: the Day and Week views render the read model's cells; they do not wrap `TodayContainer` and `WeekContainer`. Those hold meals, the Check-in and the Load, which the read model does not carry; ticket 37 decides how Today merges into the Day view.
- Greek copy needs Vang's sign-off (the `calendar.*` and `nav.calendar` values in `el.json`).
- Found while testing: a dimmed day (opacity) fails the colour-contrast check; the muted text colour does not.
- Phone e2e suite on this branch: 70 passed, 2 failed; the two failures (`activity.spec.ts` "I played" and `today-progress.spec.ts` Progress) fail the same way on a clean `main`, so they are not caused by the Calendar epic.
