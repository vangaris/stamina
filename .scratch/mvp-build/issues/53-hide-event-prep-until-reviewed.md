# 53: Hide tournament preparation until it is reviewed

**What to build:** A rules flag, off, that keeps tournament preparation (ticket 44) out of the app until a physio has reviewed its load cap and taper, the same way `OLYMPIC_LIFTS_REVIEWED` holds the Olympic lifts.

**Blocked by:** none

**Status:** done

**Phase:** before the friends test (ticket 46); nothing here needs a payment method

**Roadmap week:** after 44

## Why

`EVENT_PREP_LOAD_CAP` and the taper are placeholders. Vang decided on 2026-11-29 that friends do not get them until they are reviewed.

## To do (agent)

- [x] With the flag off, the API proposes and applies no tournament preparation, including an accept sent late or from offline; Events can still be added
- [x] With the flag off, the app offers no way to ask for it, in EN and EL
- [x] With the flag on, behaviour and its tests are as before
- [x] Preparation accepted before the flag existed is left as stored, and this is noted in the ticket
- [x] **`/code-review`** run and its findings fixed

## Notes

- Safety-critical: the PR needs Vang's sign-off note.
- Done 2026-11-29. The switch is `EVENT_PREP_REVIEWED` in `packages/domain/src/config.ts`; the API takes it as `eventPrepReviewed`, so both states are tested. Off: `GET` and `POST /activities/{id}/prep` answer 404 and the Prepare button is not shown (no new copy; the button is the only way to ask, in both languages). The preparation journey is skipped while off, and passed with the switch on.
- Preparation accepted before the switch existed stays as stored, with its Undo through the Change set.
- When this was closed, the one failing test on the branch was the Greek sentence-case test, already broken on `main` and fixed by ticket 51.
