# 41: Advice topics for day, week and event

**What to build:** The Advice chat opens from a day, a week or an Event with that item as context and can offer Options.

**Blocked by:** 39: Change questions, Scope and optional suggestions

**Status:** ready-for-agent

**Phase:** A (owner-only; nothing here needs a payment method)

**Roadmap week:** after 32 (Calendar epic)

## Why

Part of the Calendar epic. The full file list, interfaces and rationale are in `docs/designs/calendar-first-program.md`, section "Ticket 41: Advice topics for day, week and event". Read it, the "Technical Plan" and the glossary terms added in ticket 33 before writing code.

## Scope

See the design section above. It is the single source for the files to create or change; this ticket does not copy it.

## Rules that apply

- Rules own the numbers; the AI only phrases or picks Option IDs. Health data stays out of logs, error reports, analytics and AI prompts.
- Every string exists in EN and EL, in wellness wording.
- Nothing here needs a payment method; the flow works with `AI_PROVIDER` unset.
- AI prompts and validators need Vang's sign-off.

## To do (agent)

- [ ] A day, a week and an Event can each open the Advice chat with that item as context
- [ ] An answer can carry Option buttons that enter the ticket 39 flow
- [ ] A test shows no health value reaches the AI prompt
- [ ] **`/code-review`** run and its findings fixed

## Notes

- Created 2026-11-20 by ticket 33 from the design in `docs/designs/calendar-first-program.md`.
