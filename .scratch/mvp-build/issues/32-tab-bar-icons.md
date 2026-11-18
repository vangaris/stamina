# 32: Outline icons above the tab labels

**What to build:** Each of the four tabs (Today, Session, Meals, Progress) gets an outline icon above its text label in the bottom navigation. The label stays, so the icon is a help for scanning and never the only signal. One small icon family (outline, 24 px, stroke 2, round caps and joins) lives in the UI kit and is what later screens use for any new icon.

**Blocked by:** none

**Status:** done

**Phase:** A (owner-only; nothing here needs a payment method)

**Roadmap week:** after 31

## Why

The Runna study (`docs/design/runna-ux-study.md`, ticket 29) found that Runna's tab bar pairs an outline icon with every label and keeps one icon style across the app. Stamina's tab bar is text only, and its few inline icons (the Advice bubble, the carousel arrows, the close cross) are already outline with round ends, so the style fits and nothing has to be restyled.

## Scope

- `BottomNav` takes an optional icon per item and draws it above the label; an item without an icon looks as it does today. The icon is decoration (`aria-hidden`); the accessible name is still the label.
- A small icon package in the UI kit (`packages/ui/icon`: one `Icon` component with a closed set of names as an enum, each an inline SVG path, drawn with `currentColor`) holding the four tab icons and the existing inline ones (Advice, close, previous and next). No icon font, no new dependency.
- The tab bar keeps its 44 px targets, focus ring and the active state; the active tab is still marked by more than colour.
- The dev page shows the icon set and the tab bar with icons in both themes.

## Rules that apply

- Wellness wording and EN/EL: no new copy (labels exist); nothing to translate.
- Colour is never the only signal: the active tab keeps its text and its current mark.
- No new dependency and nothing that needs a payment method.

## Design (2026-11-18)

- **`packages/ui/icon`**: `Icon` takes one prop, `name: IconName` (a string enum: today, session, meals, progress, advice, close, previous, next). The strokes live in `config.ts` as `ICON_PATHS: Record<IconName, readonly string[]>`, so an icon cannot be added to the enum without being drawn. Every icon is a 24 x 24 outline, stroke 2, round caps and joins, `currentColor`, `size-6` by default (the parent can add classes). The svg is `aria-hidden` and not focusable: the control around an icon carries the accessible name.
- **`BottomNav`** gets `icon?: IconName` on each item and draws it above the label; no icon looks as before. The label stays.
- The app shell takes the icon of each tab from `tabs` in `router.ts` (not `config.ts`, which the Vite config also imports and cannot pull in a workspace UI package).
- **Replaced inline marks:** the Advice button, the Sheet close cross and the Carousel previous and next arrows (text chevrons before). Other component-internal marks (checkbox tick, select chevron and so on) are not part of this ticket.
- Tests: every name draws its own strokes, the outline attributes, decoration-only a11y, BottomNav with and without icons; the dev page shows the set and the tab bar.

## To do (agent)

- [x] **Design note:** the `Icon` interface (name enum, size and label props), the four tab glyphs, where the existing inline SVGs move to it
- [x] **`packages/ui/icon`** with its own package, demo and jsdom tests (renders the right path per name, hides itself from assistive technology, uses `currentColor`)
- [x] **`BottomNav` icons** (optional icon per item), tests, the four tabs wired in the app shell
- [x] **Replace the inline icons** of the Advice button, the Sheet close and the Carousel arrows with `Icon`, unchanged to look at
- [~] **UI kit e2e** (axe, 44 px, both themes) and the visual baselines (macOS and, from the CI artifact, Linux) refreshed
- [x] **`/code-review`** run and its findings fixed (Linux baselines left within the guard's tolerance)

## Decisions for Vang

- [x] **Icon style:** confirmed by Vang 2026-11-18: outline, 24 px, stroke 2, round caps and joins (as the existing inline icons)? Recommended yes.

## Notes

- Created 2026-11-18 from the adopt list of ticket 29. Colour-coded Session focus tags are a possible follow-up once this exists; they need colour tokens and a text label beside the colour.
