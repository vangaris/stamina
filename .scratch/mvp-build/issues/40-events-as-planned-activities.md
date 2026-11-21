# 40: Events as planned Activities

**What to build:** The user adds, cancels and plays an Event (padel, competition, tournament) as a planned Activity.

**Blocked by:** 35: Calendar read model and route, 49: Change questions flow

**Status:** done

**Phase:** A (owner-only; nothing here needs a payment method)

**Roadmap week:** after 32 (Calendar epic)

## Why

Part of the Calendar epic. The full file list, interfaces and rationale are in `docs/designs/calendar-first-program.md`, section "Ticket 40: Events as planned Activities". Read it, the "Technical Plan" and the glossary terms added in ticket 33 before writing code.

## Scope

See the design section above. It is the single source for the files to create or change; this ticket does not copy it.

## Rules that apply

- Rules own the numbers; the AI only phrases or picks Option IDs. Health data stays out of logs, error reports, analytics and AI prompts.
- Every string exists in EN and EL, in wellness wording.
- Nothing here needs a payment method; the flow works with `AI_PROVIDER` unset.
- The migration takes the next free number (0026 or later; 0025 went to ticket 42) and needs Vang's sign-off.

## To do (agent)

- [x] A user can add a padel match, a competition or a tournament as a planned Activity, including one more than a day ahead
- [x] Cancelling adds a cancel row, and Load and Adaptations skip a cancelled Activity
- [x] Adding an Event opens the ticket 49 flow (when it raises a suggestion, that is, when it falls close to a heavy Session)
- [x] Playing an Event writes the played Activity through the existing path (logging "I played" for that day; the Event is then marked played)
- [x] **`/code-review`** run and its findings fixed

## Notes

- Built as: `activity.source = event` and `activity.event_kind` (migration `0027`), planned = false, hard, so the existing unplanned-Activity rule raises the suggestion; an Event carries no Load until played (Load and Progress read played Activities only) but the rules, meals and Calendar know the day is taken. `activity_cancel` (activity id, reason `cancelled` or `played`, append-only, forced RLS) takes an Event off the calendar; `markEventsPlayed` adds the `played` row when the same day is logged, so it never counts twice. A suggestion raised on a cancelled Event stops standing (`isAdaptationSupported`).
- `POST /activities/events` (replay-safe by id; yesterday to `MAX_PLANNED_EVENT_DAYS = 365` ahead) answers with `suggestionId`, which opens the ticket 49 sheet; `POST /activities/{id}/cancel`. Both queue offline in app-core. Web: the Calendar's "Add an event" sheet (`features/calendar-event`) and a Cancel button on each Event in the Day view. `TextField` gained a `date` type.
- Not done here: the stored future weeks are not moved around an Event (only a suggestion is raised); placing Sessions around events and the tournament peak is ticket 44.
- Vang's sign-off needed: migration `0027_activity_events.sql` and the EN and EL strings under `calendarEvent`.
- Created 2026-11-20 by ticket 33 from the design in `docs/designs/calendar-first-program.md`.
