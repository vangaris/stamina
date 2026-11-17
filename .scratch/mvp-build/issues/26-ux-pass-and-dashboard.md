# 26: UX pass: tap and swipe instead of scrolling, a Dashboard, and a Session tab that is not empty

**What to build:** The four tabs are used with a thumb: tap and swipe, not long vertical lists. Today becomes a Dashboard of glanceable cards, and the Session tab shows the person's week of Sessions instead of a bare heading.

**Blocked by:** none (does not depend on 23 or 24; touches Greek copy, so the EL strings ride along)

**Status:** done

**Phase:** A (owner-only; nothing here needs a payment method)

**Roadmap week:** after 22

## Why

- The **Session tab is empty**: `apps/web/src/pages/SessionPage.vue` renders only an `<h1>`. A person who taps Session sees a title and nothing else; Sessions are reachable only through Today.
- Several screens are **long lists** the person has to scroll (Today timeline, Meals slots, Progress, Settings). On a phone the common actions should be one tap or one swipe away.
- Vang's brief (2026-11-15): use sliders (swipeable cards) instead of long lists, keep it easy to click and tab, create a dashboard.

## Design notes (decide in the Design step, see `skill://stamina-architecture` and `skill://stamina-ui-component`)

- **New UI-kit components** in `packages/ui`: a swipeable carousel/slider (scroll-snap, with dots and prev/next buttons, keyboard arrows) and, if needed, a stat card. Each in its own package with a dev-page demo and tests, per the skill.
- **Dashboard** is Today's top: today's Session, next Session, week Load, water, Check-in prompt, as cards. No new numbers: every figure comes from the API/domain (rules own the numbers); this ticket only arranges what exists (`GET /program`, `/progress`, `/nutrition`).
- **Session tab**: the week's Sessions as a slider (one card per Session: day, focus, minutes, done or not), tap opens `/session/:id`. Empty state when no Program yet.
- Client layering unchanged: container, one composable, `mediator.send()`. No new endpoint unless the Session list needs one (check `GET /program` first).
- Copy: EN and EL for every new string; wellness wording only.

## Acceptance

- [x] Audit done and recorded in Notes: for each tab (Today, Session, Meals, Progress) and Settings, the main task, what has to be scrolled at phone width (375 x 667), and the chosen fix (slider, tabs within the screen, collapsed section, or leave)
- [x] Session tab shows the week's Sessions (day, focus, minutes, done state), opens one on tap, and has an empty state before a Program exists; no longer a bare heading
- [x] Today is a Dashboard: today's Session, next Session, week Load, water and the Check-in prompt are visible without scrolling at 375 x 667
- [x] A slider component in `packages/ui` (swipe, snap, dots, prev/next buttons, arrow keys, `aria-roledescription="carousel"`), with unit tests, dev-page demo and its a11y spec
- [x] Long lists replaced by sliders or in-screen tabs where the audit says so; every primary action is reachable in one tap and no tap target is under 44 x 44 px
- [x] Onboarding and sign-in restyled in the Notion-style language of `docs/design/notion-style-prompt.md` (quiet canvas, big left-aligned headline, one pinned primary button, option cards and tiles with selected state, round back button): the existing steps only, with the real sign-in methods (emailed code, Google) and the real launch sports; the new "help with" step and Apple sign-in need a product decision first and are out unless Vang adds them
- [x] Every new string in EN and EL (CI missing-key check green); the Greek journey and the other Playwright specs updated and passing with axe (light and dark, phone width)
- [x] Full test suite and typecheck green; `/code-review` run

## Notes

- Created 2026-11-15 from Vang's request in chat. Confirmed in the repo that `SessionPage.vue` is a stub (11 lines, heading only); the rest of the findings come from the audit step.
- Safety-critical copy (`screening.*`, `referred.*`, `stopFlag.*`, `settings.data.*`) must not change wording; only layout. Any change there needs Vang's sign-off note in the PR.
- Notion-style design prompt for Claude Design: `docs/design/notion-style-prompt.md` (it lists where the prompt differs from the product: no Apple sign-in, different launch sports, no "help with" step yet).
- Design brief for Claude Design: `docs/design/ux-pass-brief.md` (screens, tokens, rules). Its output is reference only; the UI stays Vue in `packages/ui`.
- 2026-11-15 audit, Today at 375 x 667 (new person, no Session today): 890 px tall; header, a server-status line, Check-in (210 px), Unlock Meals (134 px), timeline; no hint of what to do next, and a Session on a later day was not shown at all. Fix (part 2): an "Up next" card (the first Session not done, with Start, Continue or Review) on top after the stop-flag and Adaptation cards, the timeline no longer repeats Sessions, the server status moved to the bottom. Up next and the Check-in now fit in view. The Dashboard box stays open: water is not on the dashboard yet (it lives in the timeline once Meals are unlocked), and Meals and Progress sliders are still to do.
- 2026-11-15 part 3: Meals' day list is now a slider (one slide per meal, opens on the next meal); the Next meal card stays above it. Fixed a carousel bug found by the Meals spec: absolutely positioned screen-reader text in off-screen slides escaped the scroll container and widened the page (mobile Chrome then zoomed out and taps missed); the track is now `relative` and has `min-w-0`, with a regression spec. Progress was audited and left as is (four cards; the Load bars already show up to five weeks in one chart, so a slider would hide the verdict). The long-list box stays open: Settings and Check-in/onboarding have not been audited, and the Greek journey and the onboarding restyle are not done.
- 2026-11-15 part 4: the onboarding step frame is restyled (no boxed card, round 44 px back button with a thin progress bar on top, big left-aligned headline, the primary button pinned above the bottom edge). All 111 Playwright specs pass. The box stays open: the invite and sign-in screens still use the boxed card, and the fields inside each step are unchanged, so a step still holds several questions (sport, play days, intensity). One idea per screen, option cards and tiles need splitting those steps, which is a flow change for Vang to decide, as is the "help with" step.
- 2026-11-15 part 5: the invite and sign-in screens (invite code, email, emailed code) drop the boxed card for the same quiet page, with a 2xl medium headline and a base-size muted line under it. All 111 Playwright specs pass. Option cards, tiles and one idea per screen are still a flow decision for Vang.
- 2026-11-17 closing pass: audit is complete (Today, Session, Meals, Progress in the notes above; Settings grouped in ticket 27). Typecheck, lint and all 32 test tasks are green. `/code-review` (high) found seven issues in the merged work; fixed: Today showed no Session when the Up next read failed (it now shows the Program error with Retry), the Session tab no longer mounts on slide 0 and scrolls to the open Session, Carousel keys typed inside a slide are left to that control, a stale scroll flag in Carousel (now matched by index), and the water total announced twice. Left: Today and the Session tab each read the week (two requests), and the visual-regression baselines are macOS only. The onboarding box stays open: option cards, tiles and one idea per screen wait on Vang's decision in ticket 27. Playwright was not re-run in this pass (last full run: all specs passed on #70).
- 2026-11-17 onboarding close: Vang decided (ticket 27) that only the sport step moves to option cards; the "help with" step and Apple sign-in are out. The sport pick is now its own screen of full-width option cards (`ChipGroup` with `layout=cards`, `Chip` with `shape=card`, so the radio and keyboard behaviour and tests are shared), followed by a "How you play" screen (days, usual time, intensity). Steps are About, Sport, Play, Goal, Week (one fewer for food only). Unit tests, typecheck, lint and all 113 Playwright specs pass (the stop-flag spec failed once under full-suite load and passes alone, with and without this change).
