# 58: The Today dashboard

**What to build:** Today as a dashboard: hero, Check-in, suggestion, weekly load, meals, water and the next Session.

**Blocked by:** 57: Navigation: Today, Calendar, Meals and Add

**Status:** ready-for-agent

**Phase:** redesign (no payment method needed; does not block the friends test)

**Roadmap week:** redesign

Spec: `docs/designs/stamina-app-redesign.md`. Visual reference: `docs/design/stamina-app/`.

## To do (agent)

- [ ] The hero (Poster) shows today's Session or says what today is, from the read model, with Block and week
- [ ] The Check-in keeps its three scores and "Anything unusual?" in the new look (spec row 3)
- [ ] Suggestions, the rest notice, reminder and week-4 prompts and the unlock card all still appear; their place is written down here
- [ ] Weekly load uses Progress's numbers and wording and opens Progress
- [ ] Meals and water show only what the app knows (spec rows 4 and 17); next Session opens that day in the Calendar
- [ ] What the old timeline showed is still reachable
- [ ] Loading, empty, failed, offline and paused states look right in EN and EL
- [ ] **`/code-review`** run and its findings fixed

## Notes

- Rows 4 and 19 of the spec need Vang's answer.
- Created 2026-11-29 from the Claude Design prototype.
