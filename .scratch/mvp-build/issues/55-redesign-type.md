# 55: Redesign type: headings and body font

**What to build:** The design's type: heading and body families, weights and the heading scale, in English and Greek.

**Blocked by:** 54: Redesign tokens: the Modernist light theme

**Status:** ready-for-agent

**Phase:** redesign (no payment method needed; does not block the friends test)

**Roadmap week:** redesign

Spec: `docs/designs/stamina-app-redesign.md`. Visual reference: `docs/design/stamina-app/`.

## To do (agent)

- [ ] Latin is set in Archivo and Greek in the device's font (decided 2026-11-29), checked side by side on a phone width
- [ ] Fonts are self-hosted with their licence file; no request goes to Google, and the app still works offline
- [ ] The heading scale and uppercase kickers are tokens; Greek uppercase is correct with the page language set to Greek
- [ ] Greek and English headings fit at phone width without truncation
- [ ] **`/code-review`** run and its findings fixed

## Notes

- Adding the font files means downloading them: ask Vang first, naming the files, source and size.
- Created 2026-11-29 from the Claude Design prototype.
