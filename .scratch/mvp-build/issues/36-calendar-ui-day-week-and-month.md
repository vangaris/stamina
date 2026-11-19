# 36: Calendar UI: Day, Week and Month

**What to build:** The Calendar screen with Day, Week and Month views built on the read model; Month shows dots only.

**Blocked by:** 35: Calendar read model and route

**Status:** ready-for-agent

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

- [ ] Day, Week and Month render from the read model
- [ ] Month shows dots only
- [ ] A Playwright journey opens each view in EN and EL
- [ ] Greek copy has Vang's sign-off
- [ ] **`/code-review`** run and its findings fixed

## Notes

- Created 2026-11-20 by ticket 33 from the design in `docs/designs/calendar-first-program.md`.
