# 55: Redesign type: headings and body font

**What to build:** The design's type: heading and body families, weights and the heading scale, in English and Greek.

**Blocked by:** 54: Redesign tokens: the Modernist light theme

**Status:** done

**Phase:** redesign (no payment method needed; does not block the friends test)

**Roadmap week:** redesign

Spec: `docs/designs/stamina-app-redesign.md`. Visual reference: `docs/design/stamina-app/`.

## To do (agent)

- [x] Latin is set in Archivo and Greek in the device's font (decided 2026-11-29), checked side by side on a phone width
- [x] Fonts are self-hosted with their licence file; no request goes to Google, and the app still works offline
- [x] The heading scale and uppercase kickers are tokens; Greek uppercase is correct with the page language set to Greek
- [x] Greek and English headings fit at phone width without truncation
- [x] **`/code-review`** run and its findings fixed

## Notes

- Adding the font files means downloading them: ask Vang first, naming the files, source and size.
- Created 2026-11-29 from the Claude Design prototype.
- Done 2026-11-29. Archivo from `@fontsource-variable/archivo` 5.3.0 (two variable woff2 files and the OFL licence, 72 KB), downloaded with Vang's approval.
- The Calendar title uses `type-heading`: at title size the Greek name and the header's two buttons do not fit a phone. Ticket 61 can take the design's header once "Add an event" has moved (tickets 57 and 59). Kickers exist as a utility; screens use them as their own tickets restyle them.
- Found and fixed: the screen-reader table of the load bars stretched the Greek Progress page to 589px, and `expectNoTruncation` could never report a sideways scroll on a phone (it compared with `innerWidth`, which grows with the page).
- The offline Session journey failed once, in the last full run (111 others passed, 1 skipped). It did not fail in the earlier runs, and passed four times run on its own. The cause was not found.
- The Linux screenshot baselines are removed so the CI run writes new ones; add them back from its `playwright-report-journeys` artifact.

