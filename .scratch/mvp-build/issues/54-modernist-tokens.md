# 54: Redesign tokens: the Modernist light theme

**What to build:** The app takes the design's colours, shapes and rules through the tokens, light only.

**Blocked by:** none

**Status:** done

**Phase:** redesign (no payment method needed; does not block the friends test)

**Roadmap week:** redesign

Spec: `docs/designs/stamina-app-redesign.md`. Visual reference: `docs/design/stamina-app/`.

## To do (agent)

- [x] Semantic tokens carry the design's colours, with `#ae1800` for buttons and small accent text and `#ec3013` only for large text and decoration; components still use semantic roles only
- [x] Corners are square and the 2px and 1px rules exist as tokens
- [x] The dark theme is removed: tokens, theme switching, theme colour in the manifest and HTML, dark tests and dark screenshot baselines; a device set to dark shows the light app
- [x] The per-type Session colour tokens are gone, and a Session's type is words in a neutral tag
- [x] Danger and stop messages are recognisable without colour
- [x] Contrast checks in `packages/tokens` and `e2e:ui` pass for every text and control pair
- [x] **`/code-review`** run and its findings fixed

## Notes

- Decided by Vang 2026-11-29: Session types are words in a neutral tag; the per-type colour tokens are removed.
- Created 2026-11-29 from the Claude Design prototype.
- Done 2026-11-29. New role `accent-bright` for large text and decoration only (held to 3:1); no screen uses it yet. `load` is now the ink and suggestions a pale red.
- Danger without colour: danger cards are framed all round, destructive buttons are outlined, and error and stop screens already say what is wrong in words. No icons were added.
- Month and Week marks differ by shape or fill: filled square, outlined square, filled diamond, outlined diamond.
- The Linux screenshot baselines for the three tabs still show the old look: CI fails on them until they are replaced from that run's `playwright-report-journeys` artifact (`apps/web/e2e/visual.spec.ts`).
- The app icons (`apps/web/public`) still use the old colour; no ticket covers them yet.

