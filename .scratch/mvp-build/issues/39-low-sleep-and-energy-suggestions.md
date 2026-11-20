# 39: Low sleep and low energy suggestions

**What to build:** A Check-in with one low sleep or one low energy answer (2 or below) that is not poor on its own shows an optional suggestion card that lightens the day's heavy Session, at most one card per Check-in, and a poor Check-in keeps its own single card.

**Blocked by:** 38: Change set, undo and Check-in correction

**Status:** in-progress

**Phase:** A (owner-only; nothing here needs a payment method)

**Roadmap week:** after 32 (Calendar epic)

## Why

Part of the Calendar epic. The full file list, interfaces and rationale are in `docs/designs/calendar-first-program.md`, section "Ticket 39: Low sleep and low energy suggestions". Read it, the "Technical Plan" and the glossary terms added in ticket 33 before writing code.

## Scope

See the design section above. It is the single source for the files to create or change; this ticket does not copy it.

## Rules that apply

- Rules own the numbers; the AI only phrases or picks Option IDs. Health data stays out of logs, error reports, analytics and AI prompts.
- Every string exists in EN and EL, in wellness wording.
- Nothing here needs a payment method; the flow works with `AI_PROVIDER` unset.
- Migration 0024 (it only widens two CHECK constraints so the new rule ids are allowed) and the new EN and EL reasons need Vang's sign-off.

## To do (agent)

- [x] A low Check-in value (sleep or energy at or below 2) shows an optional card at most once per Check-in; a poor Check-in replaces it with its own single card
- [x] A single low sleep or energy answer lightens the Session the same way a poor Check-in does, never harder
- [x] A Correction raises a new suggestion from the corrected answers, and one built on a replaced Check-in stops standing
- [x] API-seam tests cover a low sleep value and a low energy value
- [ ] **`/code-review`** run and its findings fixed

## Notes

- Created 2026-11-20 by ticket 33 from the design in `docs/designs/calendar-first-program.md`.
- Split on 2026-11-20 while building: this ticket is the single-answer rules. The question flow it was first written with (the Event-started bottom sheet, the Scope question, the typed idea and its safe reply, the `change_proposal` and `change_note` tables) is ticket 49, because it needs Events (ticket 40) to start from and a bigger design of its own; tickets 40, 41 and 44 now wait on 49.
- Built: `LowSleep` and `LowEnergy` (`AdaptationRule`), `lowCheckinRule`, `proposeCheckins` raising them (one card per Check-in, sleep first, a poor Check-in only its own rule, soreness only `SoreArea`), `isAdaptationSupported` covering them, migration `0024_low_checkin_rules.sql` (widens `adaptation_rule_valid` and `change_set_trigger_valid`), the reason strings `adaptation.reason.low-sleep` and `low-energy` (EN and EL) and their keys in the web adaptation config.
- Deviation: the design added a `LOW_CHECKIN_VALUE` constant; `POOR_CHECKIN_SCORE` (2) already means "a low answer", so it is reused.
- An old test treated a single low answer (2, 3, 3) as "a good Check-in produces nothing"; that was the previous product rule and it is now deliberately changed (the test moved to a never-harder case for the new rules).
- Greek copy needs Vang's sign-off: `adaptation.reason.low-sleep` and `adaptation.reason.low-energy` in `el.json`.
