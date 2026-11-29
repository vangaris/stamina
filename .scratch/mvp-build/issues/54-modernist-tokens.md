# 54: Redesign tokens: the Modernist light theme

**What to build:** The app takes the design's colours, shapes and rules through the tokens, light only.

**Blocked by:** none

**Status:** ready-for-agent

**Phase:** redesign (no payment method needed; does not block the friends test)

**Roadmap week:** redesign

Spec: `docs/designs/stamina-app-redesign.md`. Visual reference: `docs/design/stamina-app/`.

## To do (agent)

- [ ] Semantic tokens carry the design's colours, with `#ae1800` for buttons and small accent text and `#ec3013` only for large text and decoration; components still use semantic roles only
- [ ] Corners are square and the 2px and 1px rules exist as tokens
- [ ] The dark theme is removed: tokens, theme switching, theme colour in the manifest and HTML, dark tests and dark screenshot baselines; a device set to dark shows the light app
- [ ] The per-type Session colour tokens are gone, and a Session's type is words in a neutral tag
- [ ] Danger and stop messages are recognisable without colour
- [ ] Contrast checks in `packages/tokens` and `e2e:ui` pass for every text and control pair
- [ ] **`/code-review`** run and its findings fixed

## Notes

- Decided by Vang 2026-11-29: Session types are words in a neutral tag; the per-type colour tokens are removed.
- Created 2026-11-29 from the Claude Design prototype.
