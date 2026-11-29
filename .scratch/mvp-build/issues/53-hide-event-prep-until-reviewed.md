# 53: Hide tournament preparation until it is reviewed

**What to build:** A rules flag, off, that keeps tournament preparation (ticket 44) out of the app until a physio has reviewed its load cap and taper, the same way `OLYMPIC_LIFTS_REVIEWED` holds the Olympic lifts.

**Blocked by:** none

**Status:** ready-for-agent

**Phase:** before the friends test (ticket 46); nothing here needs a payment method

**Roadmap week:** after 44

## Why

`EVENT_PREP_LOAD_CAP` and the taper are placeholders. Vang decided on 2026-11-29 that friends do not get them until they are reviewed.

## To do (agent)

- [ ] With the flag off, the API proposes and applies no tournament preparation, including an accept sent late or from offline; Events can still be added
- [ ] With the flag off, the app offers no way to ask for it, in EN and EL
- [ ] With the flag on, behaviour and its tests are as before
- [ ] Preparation accepted before the flag existed is left as stored, and this is noted in the ticket
- [ ] **`/code-review`** run and its findings fixed

## Notes

- Safety-critical: the PR needs Vang's sign-off note.
