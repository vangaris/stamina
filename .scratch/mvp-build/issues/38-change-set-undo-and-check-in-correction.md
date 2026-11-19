# 38: Change set, undo and Check-in correction

**What to build:** Every accepted Adaptation writes one Change set; Undo restores the earlier Session; a Check-in Correction adds a new row.

**Blocked by:** 33: Calendar epic: decisions, glossary and tickets

**Status:** ready-for-agent

**Phase:** A (owner-only; nothing here needs a payment method)

**Roadmap week:** after 32 (Calendar epic)

## Why

Part of the Calendar epic. The full file list, interfaces and rationale are in `docs/designs/calendar-first-program.md`, section "Ticket 38: Change set, undo and Check-in correction". Read it, the "Technical Plan" and the glossary terms added in ticket 33 before writing code.

## Scope

See the design section above. It is the single source for the files to create or change; this ticket does not copy it.

## Rules that apply

- Rules own the numbers; the AI only phrases or picks Option IDs. Health data stays out of logs, error reports, analytics and AI prompts.
- Every string exists in EN and EL, in wellness wording.
- Nothing here needs a payment method; the flow works with `AI_PROVIDER` unset.
- Migration 0023 needs Vang's sign-off.

## To do (agent)

- [ ] Accepting an Adaptation writes one Change set
- [ ] Undo creates a compensating Session revision
- [ ] Undo is refused, with its own error code, when a Session in the set has logged sets, was finished, was changed by a newer Change set, or is past the undo window
- [ ] A Correction adds a Check-in row and supersedes proposals built on the old value
- [ ] Export and delete keep every Check-in row
- [ ] **`/code-review`** run and its findings fixed

## Notes

- Created 2026-11-20 by ticket 33 from the design in `docs/designs/calendar-first-program.md`.
