# 47: Regenerate unstarted future weeks

**What to build:** When a stop flag or a Screening excludes a body area, the Sessions of the later stored weeks that load it are rewritten too, so a stored plan never outlives the exclusions it was built under. Profile and Limited-mode changes moved to ticket 52.

**Blocked by:** 34: Multi-week generator

**Status:** done

**Phase:** A (owner-only; nothing here needs a payment method)

**Roadmap week:** after 34 (Calendar epic)

## Why

Ticket 34 stores four weeks ahead. Until a week starts, a change to the person's schedule, Screening or stop flags should reach it: today only the current week is rewritten (new pain, through `reviseAvoidingAreas`), and a profile change does not rewrite anything, so a stored future week can keep an exercise the person has since excluded. Ticket 34 split this out because it needs a decision first: when the remade week has a different number of Sessions than the stored one, the extra stored Sessions cannot be deleted (insert-only tables) and cannot all be paired by `supersedes_id`.

## Scope

- Rewrite, for every stored week after the current one, each Session nothing was done in that loads a newly excluded area (`reviseAvoidingAreas` per week, stored by `reviseSessions`); one revision replaces one Session, so the unpaired-Session question does not arise.
- Run it after a new-pain stop flag and after a new or re-checked Screening, under `lockUser`, in the same transaction.
- Never touch a started, finished or past Session.
- Moved to ticket 52: a changed training week or profile, and a Limited-mode change, which add or remove Sessions or change more than excluded areas.

## Rules that apply

- Rules own the numbers; no AI call (rules only). Health data stays out of logs.
- A safety exclusion always wins: a week made before a new exclusion is never shown with an excluded exercise.
- Needs Vang's sign-off if it changes Screening or stop-flag behaviour.

## To do (agent)

- [x] **Design note:** the unpaired-Session rule (not needed here: revisions pair 1:1; decided in ticket 52)
- [x] A Screening or new-pain stop flag rewrites later stored weeks that load a newly excluded area
- [x] Started and past Sessions are never changed (`upcomingSessions` keeps only not-started Sessions dated today or later)
- [x] API-seam tests cover a new excluded area from a stop flag and from a Screening (training-week and Limited-mode tests move with ticket 52)
- [x] **`/code-review`** run and its findings fixed

## Notes

- Narrowed on 2026-11-21: the safety case (excluded areas) is done here; `storeScreening` now calls `reviseForNewPain`, so Screening and re-check also rewrite the current and later weeks. The existing new-pain adaptation test now counts only this week's revisions.
- Split out of ticket 34 on 2026-11-20. Ticket 34's `readStoredWeeks` already hides an earlier Block's weeks that a later Block replaces (repeat week, restart Block).
