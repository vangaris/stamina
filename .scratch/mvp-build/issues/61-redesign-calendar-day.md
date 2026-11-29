# 61: Redesign the Calendar Day view

**What to build:** The Calendar header and Day view in the design's look.

**Blocked by:** 58: The Today dashboard

**Status:** ready-for-agent

**Phase:** redesign (no payment method needed; does not block the friends test)

**Roadmap week:** redesign

Spec: `docs/designs/stamina-app-redesign.md`. Visual reference: `docs/design/stamina-app/`.

## To do (agent)

- [ ] The view switch, a week strip with marks, previous and next, and Today work
- [ ] A day shows its Day type, Session with status and reason, Activities and Events with cancel and Advice, the low Check-in note and the empty state
- [ ] The day's meals appear with their statuses, using the same Logs as Meals, and nothing shows when Nutrition is off or locked
- [ ] Offline shows what is saved, as now
- [ ] **`/code-review`** run and its findings fixed

## Notes

- Showing meals in the Day view is new here; it must reuse the nutrition feature through its public interface.
- Created 2026-11-29 from the Claude Design prototype.
