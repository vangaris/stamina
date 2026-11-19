# 47: Regenerate unstarted future weeks

**What to build:** When the profile, Screening or a stop flag changes, the Sessions of weeks that have not started are remade for the new inputs, so a stored plan never outlives the exclusions or schedule it was built under.

**Blocked by:** 34: Multi-week generator

**Status:** ready-for-agent

**Phase:** A (owner-only; nothing here needs a payment method)

**Roadmap week:** after 34 (Calendar epic)

## Why

Ticket 34 stores four weeks ahead. Until a week starts, a change to the person's schedule, Screening or stop flags should reach it: today only the current week is rewritten (new pain, through `reviseAvoidingAreas`), and a profile change does not rewrite anything, so a stored future week can keep an exercise the person has since excluded. Ticket 34 split this out because it needs a decision first: when the remade week has a different number of Sessions than the stored one, the extra stored Sessions cannot be deleted (insert-only tables) and cannot all be paired by `supersedes_id`.

## Scope

- Decide how an unpaired stored Session leaves the Program (a new revision marked as removed, a read rule such as the one `readStoredWeeks` uses for a later Block, or a cancel record); record it in the design.
- Remake the Sessions of every stored week that has not started and has no logged set, from the person's current inputs, through `reviseSessions` where the count matches.
- Run it after a profile update, a new Screening and a stop-flag report, under `lockUser`.
- Never touch a started, finished or past week.

## Rules that apply

- Rules own the numbers; no AI call (rules only). Health data stays out of logs.
- A safety exclusion always wins: a week made before a new exclusion is never shown with an excluded exercise.
- Needs Vang's sign-off if it changes Screening or stop-flag behaviour.

## To do (agent)

- [ ] **Design note:** the unpaired-Session rule
- [ ] A profile, Screening or stop-flag change remakes unstarted future weeks
- [ ] Started and past weeks are never changed
- [ ] API-seam tests cover a new excluded area, a changed training week and a Limited-mode change
- [ ] **`/code-review`** run and its findings fixed

## Notes

- Split out of ticket 34 on 2026-11-20. Ticket 34's `readStoredWeeks` already hides an earlier Block's weeks that a later Block replaces (repeat week, restart Block).
