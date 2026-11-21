# 45: Redesign by tokens

**What to build:** Restyle the app through tokens, using ideas from the Runna study, in increments (Today and Week first, then Month).

**Blocked by:** 37: Remove the Session slider and merge Today

**Status:** done

**Phase:** A (owner-only; nothing here needs a payment method)

**Roadmap week:** after 32 (Calendar epic)

## Why

Part of the Calendar epic. The full file list, interfaces and rationale are in `docs/designs/calendar-first-program.md`, section "Ticket 45: Redesign by tokens". Read it, the "Technical Plan" and the glossary terms added in ticket 33 before writing code.

## Scope

See the design section above. It is the single source for the files to create or change; this ticket does not copy it.

## Rules that apply

- Rules own the numbers; the AI only phrases or picks Option IDs. Health data stays out of logs, error reports, analytics and AI prompts.
- Every string exists in EN and EL, in wellness wording.
- Nothing here needs a payment method; the flow works with `AI_PROVIDER` unset.
- No safety-critical path is touched beyond the usual review.

## To do (agent)

- [x] The new tokens apply to Today and Week, then Month
- [x] Approved Greek copy and safety wording are unchanged
- [x] Visual baselines are rebuilt
- [x] **`/code-review`** run and its findings fixed

## Notes

- First increment, from the Runna study's "colour-coded workout types (adapt, later)": three Session-type colour roles (`session-lower`, `session-upper`, `session-recovery`, each with soft and on-soft, light and dark, contrast-tested), a `Tag` UI component (`@stamina/ui-tag`) and a `SessionFocusTag` in the program feature. The focus name stays as text beside the colour, so colour is never the only signal. It shows on Today, the Week and Day views and the Session card; the Session dot in Week and Month takes the same colour.
- No copy changed. The local visual baselines (darwin) did not change because their pages hold no Session; the linux baselines are made in CI. Further increments (type scale, spacing, tab icons) stay for later tickets if wanted.
- Created 2026-11-20 by ticket 33 from the design in `docs/designs/calendar-first-program.md`.
