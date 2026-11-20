# 43: Training styles and Olympic lifts

**What to build:** Training styles (simple gym, CrossFit, calisthenics, weightlifting, Hyrox) put their signature movements, including Olympic lifts, into the Program.

**Blocked by:** 42: Likes, 34: Multi-week generator

**Status:** in-progress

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

- [x] A user can choose a style in Settings (the onboarding step is ticket 51)
- [x] A weightlifting Program includes snatch and clean and jerk when Screening and Limited mode allow them (domain-tested; held out of every Program by `OLYMPIC_LIFTS_REVIEWED = false` until the physio box below is ticked)
- [x] A calisthenics Program includes pull-ups
- [x] A slot whose pool is below `MIN_STYLE_POOL` falls back to the unstyled pool (the domain returns `styleFallback`; showing it on the plan is ticket 51)
- [ ] A physio has reviewed the Olympic lifts
- [x] **`/code-review`** run and its findings fixed

## Notes

- Decided with Vang: a style implies its usual kit (`STYLE_EQUIPMENT`, on top of `DEFAULT_EQUIPMENT`) until ticket 50 lets people set equipment; the Olympic lifts ship behind `OLYMPIC_LIFTS_REVIEWED`.
- Style is stored on `profile.training_style` and set through `GET/PUT /training-style`, so the profile schemas and onboarding are untouched. Migration `0026` (exercise `styles`, sources `stamina`/licence `own`, `profile.training_style`) needs Vang's sign-off, as do the EN/EL strings under `settings.style` and the Greek instructions in `olympic-lifts.json`.
- The physio box stays open: flip `OLYMPIC_LIFTS_REVIEWED` in `packages/domain/src/config.ts` once reviewed. Style tags per exercise are rule-drafted; review them in `docs/exercise-library-review.md`.
- Created 2026-11-20 by ticket 33 from the design in `docs/designs/calendar-first-program.md`.
