# 52: Regenerate unstarted weeks for schedule and mode changes

**What to build:** When the person changes their training week (days, minutes, Sessions per week) or their Training mode becomes Limited, the unstarted stored weeks are remade for it.

**Blocked by:** 47: Regenerate unstarted future weeks

**Status:** ready-for-agent

**Phase:** A (owner-only; nothing here needs a payment method)

**Roadmap week:** after 47 (Calendar epic)

## Why

Ticket 47 rewrites later weeks for a newly excluded area, which pairs each revision with one Session. A changed schedule can change how many Sessions a week has, and the stored tables are insert-only, so an extra stored Session cannot be deleted and cannot all be paired by `supersedes_id`. A switch to Limited mode removes jump and change-of-direction work and the sport-support slot, which `reviseAvoidingAreas` does not do.

## Scope

- Decide how an unpaired stored Session leaves the Program (a new revision marked as removed, a read rule such as the one `readStoredWeeks` uses for a later Block, or a cancel record); record it in the design.
- Remake unstarted weeks from the current inputs after a profile training-week change and after a Limited-mode change, through `reviseSessions` where the count matches.
- Never touch a started, finished or past week.

## Rules that apply

- Rules own the numbers; no AI call. Health data stays out of logs.
- A safety exclusion always wins. Needs Vang's sign-off if it changes Screening or stop-flag behaviour.

## To do (agent)

- [ ] **Design note:** the unpaired-Session rule
- [ ] A training-week change remakes unstarted future weeks
- [ ] A switch to Limited mode removes Limited-excluded work from unstarted weeks
- [ ] Started and past weeks are never changed
- [ ] API-seam tests cover both
- [ ] **`/code-review`** run and its findings fixed

## Notes

- Split out of ticket 47 on 2026-11-21.
