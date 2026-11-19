# 44: Whole-Program reshape and event preparation

**What to build:** With a tournament on the Calendar, the Program is reshaped toward its date, shown as a diff, and accepted or declined.

**Blocked by:** 34: Multi-week generator, 38: Change set, undo and Check-in correction, 39: Change questions, Scope and optional suggestions, 40: Events as planned Activities

**Status:** ready-for-agent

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

- [ ] With a tournament on the Calendar the user can reshape stored weeks toward its date, sees a diff, and accepts or declines
- [ ] Added load never exceeds `EVENT_PREP_LOAD_CAP`; a stop flag, Limited mode, Screening or Nutrition-off blocks it
- [ ] Accept writes one Change set across the weeks and Undo restores them
- [ ] **`/code-review`** run and its findings fixed

## Notes

- Created 2026-11-20 by ticket 33 from the design in `docs/designs/calendar-first-program.md`.
