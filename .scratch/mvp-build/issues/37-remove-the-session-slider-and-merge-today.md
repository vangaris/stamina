# 37: Remove the Session slider and merge Today

**What to build:** Remove the Session slider and its tab; `/today` becomes the Day view.

**Blocked by:** 36: Calendar UI: Day, Week and Month

**Status:** in-progress

**Phase:** A (owner-only; nothing here needs a payment method)

**Roadmap week:** after 32 (Calendar epic)

## Why

Part of the Calendar epic. The full file list, interfaces and rationale are in `docs/designs/calendar-first-program.md`, section "Ticket 37: Remove the Session slider and merge Today". Read it, the "Technical Plan" and the glossary terms added in ticket 33 before writing code.

## Scope

See the design section above. It is the single source for the files to create or change; this ticket does not copy it.

## Rules that apply

- Rules own the numbers; the AI only phrases or picks Option IDs. Health data stays out of logs, error reports, analytics and AI prompts.
- Every string exists in EN and EL, in wellness wording.
- Nothing here needs a payment method; the flow works with `AI_PROVIDER` unset.
- No safety-critical path is touched beyond the usual review.

## To do (agent)

- [x] `/session` and the Session tab are gone (the merge of Today into the Day view, with `/today` redirecting, moved to ticket 48)
- [x] `SessionDetail` (`/session/:id`) still works
- [x] The app builds, typechecks and passes its tests with no reference to the removed files
- [x] The Carousel in `packages/ui` and its e2e spec are untouched
- [ ] **`/code-review`** run and its findings fixed

## Notes

- Created 2026-11-20 by ticket 33 from the design in `docs/designs/calendar-first-program.md`.

- Built 2026-11-20. Removed: `SessionsTabContainer`, `SessionSlide`, `useSessionsTab` and its test, `SessionPage`, `RoutePath.Session`, `RouteName.Session`, `TabId.Session`, the Session tab icon entry, the `nav.session` and `sessionTab.*` strings (EN and EL), `SessionSlideProps`, `e2e/session-tab.spec.ts` and the four `session-*` visual baselines. The tab bar is now Today, Calendar, Meals, Progress. `/session/:sessionId` is untouched, and so are the Carousel and its spec (Meals uses it).
- The slider's two jobs moved to the Calendar: the plan advice button on its header and the Session advice button on the Day view's Session card. The slider's "Your week" button is not replaced: Today keeps its week link, and the Calendar's Week view is the week.
- Deviation from the design: Today is not merged into the Day view, and `/today` does not redirect. That touches 29 e2e assertions and six exits, so it is ticket 48. The `/` redirect stays on Today until then.
- Specs updated: `greek-journey.spec.ts` (Calendar instead of the Session tab), `visual.spec.ts` (Calendar instead of Session), `smoke.spec.ts` and `i18n.spec.ts` (the tab lists). The Calendar's macOS visual baselines are made; the Linux ones can only come from the CI artifact of "Journeys in Chromium", and the Linux `today`, `meals` and `progress` baselines still show the old tab bar until then.
- Phone e2e: 68 passed and 3 failed before the tab-list specs were updated; after the update the 12 specs that touch the tab bar pass.
