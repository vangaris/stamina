# 44: Whole-Program reshape and event preparation

**What to build:** With a tournament on the Calendar, the Program is reshaped toward its date, shown as a diff, and accepted or declined.

**Blocked by:** 34: Multi-week generator, 38: Change set, undo and Check-in correction, 49: Change questions flow, 40: Events as planned Activities

**Status:** done

**Phase:** A (owner-only; nothing here needs a payment method)

**Roadmap week:** after 32 (Calendar epic)

## Why

Part of the Calendar epic. The full file list, interfaces and rationale are in `docs/designs/calendar-first-program.md`, section "Ticket 44: Whole-Program reshape and event preparation". Read it, the "Technical Plan" and the glossary terms added in ticket 33 before writing code.

## Scope

See the design section above. It is the single source for the files to create or change; this ticket does not copy it.

## Rules that apply

- Rules own the numbers; the AI only phrases or picks Option IDs. Health data stays out of logs, error reports, analytics and AI prompts.
- Every string exists in EN and EL, in wellness wording.
- Nothing here needs a payment method; the flow works with `AI_PROVIDER` unset.
- The load cap value needs Vang and a physio; the ticket needs Vang's sign-off and physio review. Last in the epic and the first to cut if the budget runs out.

## To do (agent)

- [x] With a tournament on the Calendar the user can reshape stored weeks toward its date, sees a diff, and accepts or declines
- [x] Added load never exceeds `EVENT_PREP_LOAD_CAP`; a stop flag, Limited mode, Screening or Nutrition-off blocks it
- [x] Accept writes one Change set across the weeks and Undo restores them
- [x] **`/code-review`** run and its findings fixed

## Notes

- The rule (`planEventPrep`, pure): the days before the event (`EVENT_TAPER_DAYS` = 3) are eased off like a lightened Session (one set fewer, one more rep in reserve); in the `EVENT_BUILD_DAYS` (14) before that, a week may add one set to main-strength exercises of non-Recovery Sessions, in date order, up to `floor(EVENT_PREP_LOAD_CAP` of that week's planned sets), never past `EVENT_PREP_MAX_SETS` (5) per exercise. Started, finished and past Sessions are never touched. Limited mode and an event that is today or past block it in the rule.
- The vetoes the rule cannot see are in the API (`planForEvent`): the rules unable to run (a pausing stop flag, a Referred Screening, no consent) is `paused`, and Nutrition off after Screening. Only a planned, not cancelled `tournament` Event has a draft.
- API: `GET /activities/{id}/prep` (draft, nothing stored) and `POST` (recomputes under `lockUser`, revises every Session through `reviseSessions`, one Change set of rule `event-prep` and scope `program` holds them; the existing Undo restores them). An event already prepared for and not undone is refused. Migration `0028_event_prep_rule.sql` only widens the rule checks.
- Deviations from the design text: the diff and accept live in a Prepare sheet on the tournament's Event row (`features/calendar-event`), not as a "Program" scope inside `features/change-flow`, whose Options are for suggestions; the weeks are revised in place (new revisions) rather than regenerated, and only the four stored weeks are read, so a tournament beyond them says there is nothing to change.
- **`EVENT_PREP_LOAD_CAP = 0.1` is a placeholder**: Vang and a physio must confirm it and the taper (and read the EN and EL copy) before this goes beyond the owner. Safety-critical sign-off needed in the PR: the cap, the taper rule, the vetoes, migration `0028`, and the strings under `eventPrep`.
- Created 2026-11-20 by ticket 33 from the design in `docs/designs/calendar-first-program.md`.
