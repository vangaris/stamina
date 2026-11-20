# 40: Events as planned Activities

**What to build:** The user adds, cancels and plays an Event (padel, competition, tournament) as a planned Activity.

**Blocked by:** 35: Calendar read model and route, 49: Change questions flow

**Status:** ready-for-agent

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

- [ ] A user can add a padel match, a competition or a tournament as a planned Activity, including one more than a day ahead
- [ ] Cancelling adds a cancel row, and Load and Adaptations skip a cancelled Activity
- [ ] Adding an Event opens the ticket 49 flow
- [ ] Playing an Event writes the played Activity through the existing path
- [ ] **`/code-review`** run and its findings fixed

## Notes

- Created 2026-11-20 by ticket 33 from the design in `docs/designs/calendar-first-program.md`.
