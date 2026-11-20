# 38: Change set, undo and Check-in correction

**What to build:** Every accepted Adaptation writes one Change set; Undo restores the earlier Session; a Check-in Correction adds a new row.

**Blocked by:** 33: Calendar epic: decisions, glossary and tickets

**Status:** done

**Phase:** A (owner-only; nothing here needs a payment method)

**Roadmap week:** after 32 (Calendar epic)

## Why

Part of the Calendar epic. The full file list, interfaces and rationale are in `docs/designs/calendar-first-program.md`, section "Ticket 38: Change set, undo and Check-in correction". Read it, the "Technical Plan" and the glossary terms added in ticket 33 before writing code.

## Scope

See the design section above. It is the single source for the files to create or change; this ticket does not copy it.

## Rules that apply

- Rules own the numbers; the AI only phrases or picks Option IDs. Health data stays out of logs, error reports, analytics and AI prompts.
- Every string exists in EN and EL, in wellness wording.
- Nothing here needs a payment method; the flow works with `AI_PROVIDER` unset.
- Migration 0023 needs Vang's sign-off.

## To do (agent)

- [x] Accepting an Adaptation writes one Change set
- [x] Undo creates a compensating Session revision
- [x] Undo is refused, with its own error code, when a Session in the set has logged sets, was finished, was changed by a newer Change set, or is past the undo window
- [x] A Correction adds a Check-in row and supersedes proposals built on the old value
- [x] Export and delete keep every Check-in row
- [x] **`/code-review`** run and its findings fixed (one nit skipped: only the latest accepted change shows Undo on Today; the API still allows undoing earlier ones, last in first out)

## Notes

- Created 2026-11-20 by ticket 33 from the design in `docs/designs/calendar-first-program.md`.

- Built 2026-11-20. Migration `0023_change_set.sql` (three insert-only tables with forced RLS; **needs Vang's sign-off**). Domain: `invertAdaptation`, `isAdaptationSupported`, `toChangeScope`, `ChangeScope`, `ChangeItemKind`, `UNDO_WINDOW_HOURS` (48), `CHECKIN_CORRECTION_DAYS` (7). API: `change-sets/` (`writeChangeSet`, `readChangeSets`, `undoChangeSet`, `readExportedChangeSets`), `latestCheckinPerDate`, `correctCheckin`, `GET /change-sets`, `POST /change-sets/{id}/undo`, `POST /checkins/correct`, the export's `changeSets`. App-core: `GetChangeSets`, `UndoChangeSet`, `CorrectCheckin` and the fake API's change sets. Web: Undo on the accepted change's card (Today) and "Change my answers" on the Check-in card.
- **A correction to the design:** it said a Check-in correction supersedes proposals "by the existing stale-basis rule". That rule compares Session revisions, which a correction does not change. What ties them is that a Check-in suggestion is raised on one Check-in's id, so a suggestion whose Check-in is no longer the latest of its day no longer stands (`isAdaptationSupported`).
- Deviations from the design: `reviseSessions` and `startBlockWeek` now return the new Session ids (the change set records them). The change set is not logged beyond the request line (no `change_set_id` or `rule_id` log fields yet). The three client requests are online only (`OfflinePolicy.Never`), not queued; the design said queue. `reminders/has-checkin-on.ts` and `invites/is-active-person.ts` stay unchanged (any Check-in on a day counts). The change history list and its screen (`features/change-history`) are not built: Undo is on the card right after an accept, from the id the accept returns, and `GET /change-sets` is there for the Calendar to use. The web Check-in correction only covers today's Check-in.
- Greek copy needs Vang's sign-off: `adaptation.changed`, `adaptation.undo`, `adaptation.undone`, `adaptation.undoRefused.*`, `checkin.correct.*`.
