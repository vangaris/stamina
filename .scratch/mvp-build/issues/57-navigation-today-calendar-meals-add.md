# 57: Navigation: Today, Calendar, Meals and Add

**What to build:** The tabs become Today, Calendar, Meals and Add. This reverses ticket 48.

**Blocked by:** 56: Redesign the UI kit

**Status:** ready-for-agent

**Phase:** redesign (no payment method needed; does not block the friends test)

**Roadmap week:** redesign

Spec: `docs/designs/stamina-app-redesign.md`. Visual reference: `docs/design/stamina-app/`.

## To do (agent)

- [ ] `/today` is a page again and the Calendar's Day view no longer embeds Today; each page has one `h1`
- [ ] Add is a button in the bottom bar that opens a sheet, announced as a button and not as a page
- [ ] Progress keeps its route, leaves the tab bar and has a way in from Today and a way back
- [ ] Settings can be reached from Today
- [ ] Where onboarding, the reveal, safety screens, stop flags, the install guide, and the reminder push and email lead is decided, written in this ticket and covered by tests; links already sent still work
- [ ] Journeys that assert the old routes are updated, with none dropped
- [ ] **`/code-review`** run and its findings fixed

## Notes

- API reminder links change only if the destination does; their copy is safety-checked copy.
- Created 2026-11-29 from the Claude Design prototype.
