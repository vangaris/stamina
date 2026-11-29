# 52: Regenerate unstarted weeks for schedule and mode changes

**What to build:** When the person changes their training week (days, minutes, Sessions per week) or their Training mode becomes Limited, the unstarted stored weeks are remade for it.

**Blocked by:** 47: Regenerate unstarted future weeks

**Status:** done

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

- [x] **Design note:** the unpaired-Session rule (a new Block replaces the old weeks; see the notes)
- [x] A training-week change remakes unstarted future weeks
- [x] A switch to Limited mode removes Limited-excluded work from unstarted weeks
- [x] Started and past weeks are never changed
- [x] API-seam tests cover both
- [x] **`/code-review`** run and its findings fixed

## Notes

- The unpaired-Session rule: nothing is deleted or paired. `remakeLaterWeeks` generates the weeks after the current one by rules from the person's inputs now into a **new Block** that starts on the first of them, and `readStoredWeeks` already lets a later Block replace an earlier Block's weeks from that day on (the rule RepeatWeek and RestartBlock use); the old rows stay as history. So the number of Sessions may differ freely. The current week is never touched, and a week with a Session already started or finished, and every week before it, is left as it is: only the weeks after the last such week are made again.
- Triggers: a profile save that changes what the engine plans from (goal, play pattern, sport, training week: `engineInputsChanged`); a Screening that changes the Training mode (full to or from Limited); the first "a doctor has said I can train" (Referred to Limited). Nothing is made without a Program or when the engine cannot run for the person. A save that changes only locale, nutrition and so on leaves the weeks alone.
- Side effects to know: an event-prep Change set or other change that revised a week that is later remade can no longer be undone to any visible effect (its Sessions are history); remaking replaces that week's plan from the current inputs.
- Split out of ticket 47 on 2026-11-21.
