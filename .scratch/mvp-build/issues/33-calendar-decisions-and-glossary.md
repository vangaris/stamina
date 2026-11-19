# 33: Calendar epic: decisions, glossary and tickets

**What to build:** The words, decisions and ticket files that the calendar epic needs before any code. Nothing here changes the app: it fixes the vocabulary, records the decisions that reverse earlier ones, and creates tickets 34 to 45 from the design.

**Blocked by:** none

**Status:** in-progress

**Phase:** A (owner-only; nothing here needs a payment method)

**Roadmap week:** after 32

## Why

The design in `docs/designs/calendar-first-program.md` reverses four recorded decisions (whole-Program change in Phase B, no free text to the AI, event prep out of the MVP, "never increase load") and uses words the glossary lacks or lists under Avoid. The review found that building without this ticket would leave each ticket to make those calls alone.

## Scope

- `GLOSSARY.md`: define Calendar, Event (a planned Activity with a calendar identity, not a separate concept), Scope, Option, Like, Training style, Change set, Undo, Correction, and a name for the question step that does not collide with Check-in, Screening or Stop flag. Align the Check-in value names with the stored columns (sleep, soreness, energy).
- `.scratch/mvp-build/spec.md`: record each reversal and the decisions of the design, with a pointer to it.
- `.scratch/mvp-build/issues/34-*.md` to `45-*.md`: one file per ticket in the design's Detailed Implementation Plan, each with Blocked by, status, acceptance boxes and a pointer to its section of the design. The beta-users ticket is separate, Phase B, and has no dependency.
- `docs/mvp-plan.md`: link the design and the reversals.

## Rules that apply

- Vocabulary comes from `GLOSSARY.md`; copy is EN and EL and in wellness wording. This ticket adds no user-facing copy.
- No code, migration or dependency changes.
- Nothing here needs a payment method.

## Design (2026-11-20)

Four documents change and nothing else. The glossary gets new terms under "The plan" and "Feedback" in its existing format (term, definition, `_Avoid_`). The spec gets a "Calendar epic" section and one line in each place a reversed decision was written. Each ticket file is a short brief that points at its section of the design instead of copying it, so the design stays the single source for file lists. The board (`scripts/tickets.sh`) must list tickets 33 to 45 with correct blockers.

## To do (agent)

- [x] **Glossary:** the new terms and the Check-in wording fix
- [x] **Spec:** the four reversals and the epic's decisions recorded
- [x] **Tickets 34 to 45** created from the design, with blockers and acceptance boxes
- [x] **Phase B beta ticket** (46) created, no dependency
- [x] **`docs/mvp-plan.md`** links the design
- [x] **`scripts/tickets.sh`** lists 33 to 45 with correct blockers

## Notes

- Ticket numbering was my call: tickets 34 to 45 follow build order with plain two-digit numbers, because the board script reads only those (the design's first draft used 35a to 35d). Vang can renumber; the design and the tickets would need the same edit. Ticket 46 is the Phase B beta ticket.
- Created 2026-11-20 from the design in `docs/designs/calendar-first-program.md`.
