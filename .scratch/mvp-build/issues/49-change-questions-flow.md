# 49: Change questions flow

**What to build:** Adding an Event opens the Change questions in a bottom sheet: the first question is how far the change should reach, the rules offer Options as buttons, a typed idea maps to a confirmed Option or to "pick one", and an accepted Option goes through the existing Adaptation and Change set path.

**Blocked by:** 39: Low sleep and low energy suggestions, 38: Change set, undo and Check-in correction

**Status:** ready-for-agent

**Phase:** A (owner-only; nothing here needs a payment method)

**Roadmap week:** after 39 (Calendar epic)

## Why

This is the flow ticket 39 was first written with, split out because it is a design of its own: it needs a stored flow state, a scope negotiator, a deterministic typed-idea matcher with a new pain, injury and illness detector (new safety logic), a private note, and a bottom sheet. It also starts from an Event, which is ticket 40, so the first version can start from a logged Activity and Events join it when they exist.

## Scope

The design's ticket 39 section lists the pieces: `change_proposal` and `change_note` (the next free migration number; `0025` went to ticket 42), `negotiateScope`, `reconcileAfterAccept`, `matchTypedIdea`, `detectHealthWording` and their closed data (scope values, question ids, option kinds, EN and EL keyword sets), `refreshAdaptations` taking an optional event trigger, the `change-flow` API and routes, the app-core requests and the `change-flow` web feature with its strings. The single-answer rules are done in ticket 39.

## Rules that apply

- Rules own the numbers; the AI only phrases or picks Option IDs, and the whole flow works with `AI_PROVIDER` unset. Health data stays out of logs, error reports, analytics and AI prompts; the raw typed text is a private note the AI never sees.
- Pain, injury or illness wording gets the fixed safe reply and a pointer to the Check-in, never an Option.
- Every string exists in EN and EL, in wellness wording.
- The new migration, the EN and EL copy, the health-wording detector and every veto (Stop flag, Limited mode, Screening) need Vang's sign-off.

## To do (agent)

- [ ] **Design note:** the flow's states, where Options come from (the rules' feasible changes for the trigger), and what the typed intents are
- [ ] An Event (or, until Events exist, a logged Activity) starts a bottom-sheet question flow whose first question is the Scope, and it ends in an accept
- [ ] A typed idea is mapped to a confirmed Option or to "pick one"; pain, injury or illness wording gets the fixed safe reply
- [ ] The flow works with `AI_PROVIDER` unset
- [ ] API-seam tests cover a padel Activity, a typed idea and the safe reply
- [ ] **`/code-review`** run and its findings fixed

## Notes

- Split out of ticket 39 on 2026-11-20. Tickets 40, 41 and 44 wait on this one.
