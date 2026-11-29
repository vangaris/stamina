# 56: Redesign the UI kit

**What to build:** The shared components look like the design, with the same interfaces.

**Blocked by:** 54: Redesign tokens: the Modernist light theme, 55: Redesign type: headings and body font

**Status:** ready-for-agent

**Phase:** redesign (no payment method needed; does not block the friends test)

**Roadmap week:** redesign

Spec: `docs/designs/stamina-app-redesign.md`. Visual reference: `docs/design/stamina-app/`.

## To do (agent)

- [ ] Button (primary with trailing arrow, secondary, ghost, icon), card, tag, chip group, tabs, select, text field, checkbox, stepper, sheet, toast, progress bar, load bars and bottom bar match the design
- [ ] A square-cell choice grid exists in one place, as one component or a chip-group variant, keyboard and screen-reader friendly
- [ ] Component tests and the dev page cover each state; `e2e:ui` passes (contrast, 44px targets, focus, reduced motion, sheet focus trap)
- [ ] **`/code-review`** run and its findings fixed

## Notes

- Read `skill://stamina-ui-component` first.
- Created 2026-11-29 from the Claude Design prototype.
