# Design brief: Stamina UX pass (ticket 26)

Paste this into Claude Design as the prompt. Source ticket: `.scratch/mvp-build/issues/26-ux-pass-and-dashboard.md`. The Claude Design output is reference only; the real UI is Vue 3 + Tailwind v4 in `packages/ui` and is built in code.

## The product

Stamina is a mobile-first PWA: an AI coach that plans training, food and recovery around the sport a person plays. Wellness wording only (never medical: no treat, cure, diagnose). Used one-handed, on a phone, often right after playing. English and Greek (Greek strings run about 20 percent longer, so design for that).

## What to design (phone, 375 x 812, light and dark)

1. **Dashboard (the Today tab).** Glanceable cards, everything below visible without scrolling at 375 x 667:
   - Today's Session (day, focus, minutes, a clear Start button).
   - Next Session.
   - Week Load: a small bar chart of up to five weeks (this week last, planned part dashed) and one verdict line.
   - Water: a bar with two quick-add buttons (250 ml and 500 ml).
   - Check-in prompt: three one-tap answers.
   - A sticky "I played" button above the tab bar.
2. **Session tab (currently empty, only a heading).** The week's Sessions as a **swipeable slider**: one card per Session with day, focus, minutes, done or not done, and a Start or Review action. Dots and prev/next buttons under it. An empty state for a person with no Program yet ("Your week is being built").
3. **Slider pattern** to replace long vertical lists wherever it fits: scroll-snap cards, dots, arrow buttons, keyboard arrows, one card visible with the next one peeking at the edge. Show it used for Meals (one card per meal slot) and for Progress (weekly cards).
4. **Tab bar.** Four tabs: Today, Session, Meals, Progress, plus Settings reachable from Today's header. Active state clear in light and dark.

## Rules the design must keep

- No long scrolling for a primary task: every main action is one tap or one swipe from its tab.
- Tap targets at least 44 x 44 px (`--st-space-tap: 2.75rem`). Visible focus ring on everything (2 px, `--st-color-focus`, 2 px offset).
- Text contrast AA in both themes. Honour reduced motion (no motion longer than a frame).
- Numbers are shown, never invented: Load, minutes, sets and targets all come from the rules engine, so use plausible placeholders and label them as examples.

## Design tokens (use these, nothing else)

Font: system UI stack (`system-ui, -apple-system, "Segoe UI", Roboto`). Sizes: xs 0.75, sm 0.875, base 1, lg 1.25, xl 1.5, 2xl 2, 3xl 3 rem. Spacing: 0.5, 0.75, 1, 1.5, 2 rem. Radius: md 0.5 rem, lg 1 rem, pill. Motion: 150 ms and 250 ms.

| Role | Light | Dark |
|---|---|---|
| bg | #f6f7f6 | #0f1110 |
| surface | #ffffff | #1a1d1c |
| surface-sunken | #eceeed | #2a2f2d |
| text / text-muted | #1a1d1c / #565d5a | #f6f7f6 / #c3c8c6 |
| border / border-strong | #c3c8c6 / #6b7370 | #3f4543 / #6b7370 |
| accent (primary action, done) | #17703f on #ffffff | #4cc07f on #0f1110 |
| accent-soft | #e8f6ee on #145a35 | #0f3f26 on #cdeedb |
| load (training load) | #1f66c2 on #ffffff | #5a9be8 on #0f1110 |
| load-soft | #e8f1fc on #0f2f5c | #0f2f5c on #e8f1fc |
| suggest (adaptation hints) | #f5b820 on #1a1d1c | #f5b820 on #1a1d1c |
| suggest-soft | #fff4d6 on #6b4500 | #4a3000 on #fbc943 |
| danger | #c62828 on #ffffff | #f28b82 on #0f1110 |
| focus | #1f66c2 | #8ab9f1 |

Existing UI-kit components to reuse as the visual language: bottom-nav, button, card, chip and chip-group, progress-bar, load-bars, set-dots, sheet, stepper, suggestion-card, tabs, toast.

## Deliverable

Screens for the Dashboard, Session tab (with data and empty state), a Meals slider and a Progress slider, each in light and dark, plus the slider component in its states (first, middle, last card; focused; reduced motion). Short notes on anything that needs more than one tap.
