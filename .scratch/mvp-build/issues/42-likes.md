# 42: Likes

**What to build:** The user marks exercises they like beside dislikes; Likes rank those exercises ahead of otherwise equal ones when a week is generated (swaps and Recovery picks do not use them yet). Food likes and preferred equipment moved to ticket 50.

**Blocked by:** 33: Calendar epic: decisions, glossary and tickets

**Status:** in-progress

**Phase:** A (owner-only; nothing here needs a payment method)

**Roadmap week:** after 32 (Calendar epic)

## Why

Part of the Calendar epic. The full file list, interfaces and rationale are in `docs/designs/calendar-first-program.md`, section "Ticket 42: Likes". Read it, the "Technical Plan" and the glossary terms added in ticket 33 before writing code.

## Scope

See the design section above. It is the single source for the files to create or change; this ticket does not copy it.

## Rules that apply

- Rules own the numbers; the AI only phrases or picks Option IDs. Health data stays out of logs, error reports, analytics and AI prompts.
- Every string exists in EN and EL, in wellness wording.
- Nothing here needs a payment method; the flow works with `AI_PROVIDER` unset.
- Migration 0025 needs Vang's sign-off.

## To do (agent)

- [x] A user can like and unlike exercises and sees them in Settings
- [x] Likes rank exercises first among equal candidates; dislikes still hard-filter and safety still wins
- [x] Likes appear in export and are removed on delete
- [ ] **`/code-review`** run and its findings fixed

## Notes

- Food likes and preferred equipment split out to ticket 50 on 2026-11-20 (foods need meal-idea weighting; equipment has no effect while it is the fixed `DEFAULT_EQUIPMENT`).
- A like is a tie-breaker in the picker's rank key, not a numeric weight; a like and a dislike of one exercise never both stand.
- Vang sign-off needed in the PR: migration 0025 and the Greek strings under `settings.likes`.
- Created 2026-11-20 by ticket 33 from the design in `docs/designs/calendar-first-program.md`.
