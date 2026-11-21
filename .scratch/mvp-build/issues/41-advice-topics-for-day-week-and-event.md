# 41: Advice topics for day, week and event

**What to build:** The Advice chat opens from a day, a week or an Event with that item as context and can offer Options.

**Blocked by:** 49: Change questions flow

**Status:** done

**Phase:** A (owner-only; nothing here needs a payment method)

**Roadmap week:** after 32 (Calendar epic)

## Why

Part of the Calendar epic. The full file list, interfaces and rationale are in `docs/designs/calendar-first-program.md`, section "Ticket 41: Advice topics for day, week and event". Read it, the "Technical Plan" and the glossary terms added in ticket 33 before writing code.

## Scope

See the design section above. It is the single source for the files to create or change; this ticket does not copy it.

## Rules that apply

- Rules own the numbers; the AI only phrases or picks Option IDs. Health data stays out of logs, error reports, analytics and AI prompts.
- Every string exists in EN and EL, in wellness wording.
- Nothing here needs a payment method; the flow works with `AI_PROVIDER` unset.
- AI prompts and validators need Vang's sign-off.

## To do (agent)

- [x] A day, a week and an Event can each open the Advice chat with that item as context
- [x] An answer can carry Option buttons that enter the ticket 49 flow (one "Change my plan" button that opens the Change flow, whose buttons are the Options)
- [x] A test shows no health value reaches the AI prompt
- [x] **`/code-review`** run and its findings fixed

## Notes

- Topics: `day` (a date), `week` (its first day) and `event` (an activity id), each with one ready-made question (`why-day`, `why-week`, `about-event`). The model sees names only: a day's Session (focus and exercise names) or `rest day`, a week's Session focuses, an Event's kind (padel match, competition, tournament, sports event); never a date, sport, minutes, Check-in or area. Prompt version `advice-v2`; seven eval cases added.
- Option buttons come from the rules, never the model: an answer about a day, week or Event carries `suggestionId` when a pending unplanned-Activity suggestion is about it and the Change flow has an Option to offer. The sheet then shows "Change my plan", which opens the ticket 49 sheet; the model never picks an Option and the answer is never what changes the plan. With `AI_PROVIDER` unset the chat is unavailable as before and no button shows.
- Entry points: the Day view (day), the Week tab (week) and each Event row (event). The help text under "Asking for advice" now says a change is chosen and confirmed by the person.
- Vang's sign-off needed: the prompt (`advice-v2` intents), the EN and EL question strings, the changed help text and the `changePlan` string.
- Created 2026-11-20 by ticket 33 from the design in `docs/designs/calendar-first-program.md`.
