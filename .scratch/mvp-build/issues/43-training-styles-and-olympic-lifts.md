# 43: Training styles and Olympic lifts

**What to build:** Training styles (simple gym, CrossFit, calisthenics, weightlifting, Hyrox) put their signature movements, including Olympic lifts, into the Program.

**Blocked by:** 42: Likes, 34: Multi-week generator

**Status:** ready-for-agent

**Phase:** A (owner-only; nothing here needs a payment method)

**Roadmap week:** after 32 (Calendar epic)

## Why

Part of the Calendar epic. The full file list, interfaces and rationale are in `docs/designs/calendar-first-program.md`, section "Ticket 43: Training styles and Olympic lifts". Read it, the "Technical Plan" and the glossary terms added in ticket 33 before writing code.

## Scope

See the design section above. It is the single source for the files to create or change; this ticket does not copy it.

## Rules that apply

- Rules own the numbers; the AI only phrases or picks Option IDs. Health data stays out of logs, error reports, analytics and AI prompts.
- Every string exists in EN and EL, in wellness wording.
- Nothing here needs a payment method; the flow works with `AI_PROVIDER` unset.
- The migration takes the next free number and needs Vang's sign-off; the Olympic lifts need physio review.

## To do (agent)

- [ ] A user can choose a style in onboarding and Settings
- [ ] A weightlifting Program includes snatch and clean and jerk when Screening and Limited mode allow them
- [ ] A calisthenics Program includes pull-ups
- [ ] A slot whose pool is below `MIN_STYLE_POOL` falls back to the unstyled pool and says so on the plan
- [ ] A physio has reviewed the Olympic lifts
- [ ] **`/code-review`** run and its findings fixed

## Notes

- Created 2026-11-20 by ticket 33 from the design in `docs/designs/calendar-first-program.md`.
