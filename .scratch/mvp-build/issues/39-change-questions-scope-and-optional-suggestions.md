# 39: Change questions, Scope and optional suggestions

**What to build:** Adding an Event opens the Change questions in a bottom sheet; a low Check-in value shows an optional card; typed ideas map to confirmed Options.

**Blocked by:** 38: Change set, undo and Check-in correction

**Status:** ready-for-agent

**Phase:** A (owner-only; nothing here needs a payment method)

**Roadmap week:** after 32 (Calendar epic)

## Why

Part of the Calendar epic. The full file list, interfaces and rationale are in `docs/designs/calendar-first-program.md`, section "Ticket 39: Change questions, Scope and optional suggestions". Read it, the "Technical Plan" and the glossary terms added in ticket 33 before writing code.

## Scope

See the design section above. It is the single source for the files to create or change; this ticket does not copy it.

## Rules that apply

- Rules own the numbers; the AI only phrases or picks Option IDs. Health data stays out of logs, error reports, analytics and AI prompts.
- Every string exists in EN and EL, in wellness wording.
- Nothing here needs a payment method; the flow works with `AI_PROVIDER` unset.
- Migration 0024, the new EN and EL copy, the health-wording detector and every veto need Vang's sign-off.

## To do (agent)

- [ ] An Event starts the bottom-sheet Change questions, the first being the Scope
- [ ] A low Check-in value (sleep or energy at or below 2) shows an optional card at most once per day per rule; PoorCheckin replaces it the same day
- [ ] A typed idea is mapped to a confirmed Option or to "pick one"; pain, injury or illness wording gets the fixed safe reply
- [ ] The flow works with `AI_PROVIDER` unset
- [ ] API-seam tests cover a padel Event, a low sleep value and a typed idea
- [ ] **`/code-review`** run and its findings fixed

## Notes

- Created 2026-11-20 by ticket 33 from the design in `docs/designs/calendar-first-program.md`.
