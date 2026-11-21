# Calendar-first Program with event-driven changes

*   **Author:** Aris Vangelis
*   **Status:** Proposed
*   **Date:** 2026-11-19

--------------------------------------------------------------------------------

## Overview

Stamina's main screen becomes a calendar with Today, Week and Month views. Each day shows the Session, the meals and any extra activity the user adds (a padel game, a competition, a tournament). Adding or removing an event, or logging poor sleep or tiredness, starts a short set of questions. The user chooses how far the change reaches. The domain rules compute the adjusted Session, meals and recovery, and the user accepts, picks another option, or types an idea that the app maps to a confirmed option. Every accepted change can be undone. The user's likes, dislikes and training style shape what the rules generate. The Session-tab slider is removed. The look is rebuilt using ideas from Runna, without copying it.

This draft covers the whole epic at architecture level. Later tickets (whole-Program reshape, Olympic lifts) are sketches, not final plans.

## The Problem

Today, Stamina plans one week and offers a Session-tab carousel. A person who trains almost every day cannot see how a day, a week or a month fits together. They also cannot say "I added a padel game" or "I slept badly" and have the Session, meals and recovery adjust together. The adjustment engine already exists (ticket 14 Adaptations), but it has no calendar surface, no stored events, no way to choose how far a change reaches, and no undo. Likes and training styles do not shape the Program: only dislikes exist.

The proposed solution adds a calendar surface and a stored event over the existing Adaptation pipeline. It adds a scope choice, a short question step, a change record with undo, and style-aware exercise selection. The rules keep owning every number. The AI only phrases or picks option IDs.

## Goals

*   Calendar as the main view with Today, Week and Month. Month shows day dots first. The Session slider no longer exists.
*   The user can add and remove events (padel game, competition, tournament). The app always asks before changing anything.
*   A bad Check-in shows an optional suggestion for an adjusted day. The user can ignore it. Both the existing PoorCheckin rule (2 of 3 values at or below 2) and a single low sleep or energy score (at or below 2) can raise it.
*   The user picks the scope of each change (that day, the week, later the whole Program). The rules never widen it beyond what is safe.
*   Suggestions arrive as buttons. A typed idea is mapped to a confirmed option.
*   Every accepted change can be undone, and the user can correct a logged sleep score.
*   The Advice chat opens from any day, week, Session, exercise or meal with that item as context.
*   Likes and dislikes for foods, exercises and equipment, and training styles (simple gym, CrossFit, calisthenics, weightlifting, Hyrox) that put their signature movements into the Program.
*   Visual redesign through tokens, in increments.
*   Every string exists in EN and EL.

## Non-Goals

*   Whole-Program tournament reshape and event preparation. They are the last MVP ticket and can be dropped if the budget runs out. The multi-week generator they reuse is built early and is in scope.
*   AI-invented numbers, loads or calories.
*   Free text with any direct rule or AI effect.
*   Device sleep sync.
*   Copying Runna's assets or branding.
*   Beta users. They get their own Phase B ticket with no dependency.
*   A second visual study. Runna was studied in ticket 29.

## Open Questions

*   **Glossary wording for Check-in values.** The glossary says soreness and effort while the spec says energy. Align them in the decision ticket.
*   **Signature movements in the library.** Checked: the library has 153 exercises across four JSON files in `apps/api/src/exercises/data/`. Pull-ups exist (`pullups`, `band-assisted-pull-up`, `scapular-pull-up`). No snatch or clean and jerk exists. None has a style tag.
*   **Safety sign-offs.** Olympic lifts, tournament peaking and every new EN and EL question need Vang's explicit sign-off note, and likely physio review.
*   **Meaning of "slider".** Assumed to be the Session-tab Carousel from tickets 26 and 30. Confirm and name what replaces its jobs.

## Critical User Journeys (CUJs)

### CUJ 1: Add a padel game to today

*   **Given**: The user is signed in with a Program, and today has a Session and meals.
*   **When**: They open the calendar on Today and add a padel game at 18:00 for 90 minutes.
*   **Then**: The app asks a short question about how far the change should reach. The user answers "today". The rules compute an adjusted Session and meal targets. The app shows them as options. Nothing changes until the user accepts. After accepting, the day shows the new Session, the padel game and the new meals, and an Undo is available.

### CUJ 2: Poor sleep

*   **Given**: The user logged a Check-in with very low sleep this morning.
*   **When**: They open the calendar.
*   **Then**: The app asks whether to lighten today (for example, fewer sets or reps from a rule-made lighter version). The user accepts or picks another option. The Program for later days is unchanged unless the user chooses a wider scope and the rules allow it.

### CUJ 3: Typed idea

*   **Given**: A proposal is on screen.
*   **When**: The user types "move this to Friday".
*   **Then**: The app maps the text to a closed option ("Move to Friday") and asks the user to confirm it. The raw text stays a private note and is never sent to the AI. Text about pain, injury or illness gets the fixed safe reply and a pointer to Check-in.

### CUJ 4: Undo and correct

*   **Given**: The user accepted a change that moved a Session and changed meals. Separately, they logged a sleep score of 1 by mistake.
*   **When**: They tap Undo on the change, or correct the sleep score to 4.
*   **Then**: Undo restores the previous Session as a new revision and cancels the event's effect on meals. A sleep correction adds a new Check-in row for that date, and any proposal that depended on the old value is recomputed. A started Session that is cancelled without a reason leaves the plan as it was. The change record shows each undo or edit.

### CUJ 5: Ask the assistant about a day

*   **Given**: The user is viewing a calendar day.
*   **When**: They open the assistant from that day.
*   **Then**: The assistant answers with that day as context and offers buttons. Choosing a button that changes the Program goes through the same propose, accept and undo path.

### CUJ 6: Favorites and style

*   **Given**: The user set weightlifting as a style and marked some foods and exercises as likes and dislikes.
*   **When**: The Program is generated or adjusted.
*   **Then**: Dislikes are excluded. Likes weigh more. Weightlifting sessions include style movements the safety rules allow. Safety wins over style.

## Technical Plan (Architecture)

Design rule: one change pipeline. Everything that changes a Session goes through the existing Adaptation flow (trigger, proposal, accept, new Session revision, stale-basis rejection). The new parts feed that flow or read from it. Nothing else writes Session revisions.

### Decisions already made

*   **Sleep stays a 1 to 5 score.** A correction adds a new Check-in row for the same date. The newest row per date wins. The table stays append-only. Readers that need the current value (Adaptation context, reminders, activity checks) use a single "latest Check-in per date" read. Export and delete keep every row.
*   **An Event is a planned Activity** with a calendar identity, not a separate concept. Cancelling one adds a row in a new append-only `activity_cancel` table. Load and Adaptations skip an Activity with a cancel row. Playing an event writes the played Activity through the existing path.
*   **Meals stay derived.** Day type from Activities already changes meal targets, so meals have no revision model. Undoing an event change cancels the event.
*   **Cancelling a started Session records nothing.** A Session counts as started only when a set is logged. Cancelling before any set leaves the Session as planned. Sets already logged stay as logged partial work. No new status or table. The app cannot tell a skipped day from a day not yet done.
*   **A training style is separate from Sport.** CrossFit, Hyrox and calisthenics are already Sport Profiles, and "simple gym" is not. A style is a tag filter and soft weight on exercises.
*   **Typed ideas** go through a deterministic EN and EL matcher that returns a closed option. The user confirms it. The raw text is a private note. The AI never parses it. Health wording gets the fixed safe reply.
*   **A tournament is a dated hard Activity first.** Taper is a later Deload variant, not a new planner.
*   **The calendar shows stored future weeks.** A multi-week generator creates and stores the next 4 weeks of Sessions (the number lives in config). It is built early because the Month view and every scope choice depend on it. After a Session finishes and when the app opens, a top-up step (never inside a GET) keeps 4 weeks ahead. It honours the Block rules: past weeks are frozen, Deload cadence, RIR and start dates. Future weeks are rules-only, and AI picks run when a week becomes the current week. The current week is the week containing today. Block N+1 is created at the boundary with the same Emphasis choice as today. Stored weeks are changed only through accepted Adaptations, so a change with a wider scope updates several stored weeks in one change set. No migration is expected, because the existing unique keys already make creation idempotent.
*   **Olympic lifts are in this epic.** Snatch and clean and jerk are added to the library with style tags, in the styles ticket. They are gated by Screening and Limited mode, have progressions and EN and EL instructions, and need physio review before that ticket merges.
*   **A tournament, when one exists, is the Program's ultimate goal.** Event preparation plans toward its date. **Event preparation may add or reshape load, within a fixed cap.** This reverses the "never increase load" rule for that case only. The cap lives in domain config and is set by Vang and a physio. Stop flags, Limited mode, Screening and Nutrition-off can veto it, and nothing is added until the user accepts. The first build does not include it: it arrives with the last ticket (whole-Program reshape and event preparation).
*   **Month view** uses one capped range read (about 42 days). Day dots only.

### Pieces

0.  **Multi-week generator (early).** A pure domain function generates N weeks ahead from the Program, Block rules and rule-made Session templates, and the API stores them. A top-up step keeps N weeks ahead. Running it twice creates no duplicates. The reshape in piece 10 reuses it.
1.  **Calendar read model.** `GET /calendar?from&to` returns one cell per day (day type, Session summary, event markers, meal-day summary). The server computes the cells. The client never fans out per day. Today and Week reuse the same read with a narrower range. Offline cache covers the current week only.
2.  **Events.** Adding an event logs a planned Activity, and cancelling one inserts an `activity_cancel` row (idempotent, id made on the device). Both are triggers for the Adaptation flow.
3.  **Triggers.** Adding a sport event starts the question step, because the user did it. Automatic triggers raise only an optional suggestion, never the question step. The existing PoorCheckin rule (2 of 3 Check-in values at or below 2) stays as it is, and a new single-value rule (sleep or energy at or below 2) is added beside it. Each kind shows at most once per day, and PoorCheckin replaces the single-value suggestion on the same day. The calendar shows the suggestion as a card the user can ignore. Nothing changes unless they accept. The card and the event questions open in a bottom sheet (the existing `Sheet` in `packages/ui`), never a blocking pop-up.
4.  **Change record.** Each accepted proposal writes one insert-only `change_set` row plus items that group the Session revisions and cancel rows it caused: trigger, scope, rule ids, rules version and inputs hash. An undo is a row in a separate `change_set_undo` table, so "undone" is derived. This is also the audit record. Logs carry only the change set id and rule ids.
5.  **Undo.** Undo is an accept of the inverse. It creates a new compensating Session revision and inserts cancel rows for the Activities in the same change set. It is rejected if the Session was already played or logged, last in first out, within a stated window.
6.  **Scope and questions.** Questions are closed data (like the existing ADVICE_QUESTIONS), and the answers are stored and hashed into the inputs hash. The flow state is kept on the server as a proposal record, and the client renders it. A domain scope negotiator returns the smallest valid scope for the trigger. The user may narrow it and never widen it beyond what the rules allow. After accept, a reconcile step may raise new suggestions, and never changes anything on its own.
7.  **Typed-idea matcher.** A pure domain function maps text to a closed option or to none, with EN and EL keyword sets in config. No match falls back to "pick one".
8.  **Advice topics.** Add day, week and event topics to the existing Advice chat, reusing its item context and refusal rules.
9.  **Likes and styles.** Add likes beside dislikes for foods, exercises and equipment. Add a `TrainingStyle` enum. A style tags exercises in the library and adds a soft weight in slot selection. Dislikes hard-filter. Safety always wins. The library gains style-tagged signature movements (pull-ups, clean and jerk, snatch). Olympic lifts are gated by Screening and Limited mode.
10. **Whole-Program reshape and event preparation (last, deferrable).** When a tournament exists, it is the Program's ultimate goal: the reshape plans the stored weeks toward its date, and other changes are checked against it. Uses the multi-week generator to regenerate the stored weeks affected by a tournament or competition and shows a draft with a diff before the user accepts. The load cap from the decisions above applies here.
11. **Redesign.** Restyle through tokens in increments (Today and Week, then Month). The Session carousel is removed. Approved Greek copy and safety wording stay unchanged.

```text
 user action (add event / tired / less sleep / typed idea)
        |
        v
 trigger + dedupe --> question step (closed questions, answers hashed)
        |
        v
 scope negotiator --> rules propose options (AI may only phrase / pick IDs)
        |
        v
 user: accept / other option / typed idea -> matcher -> confirm
        |
        v
 accept --> change_set row + new Session revision (+ event rows)
        |                          |
        v                          v
 calendar read model <------- undo = compensating revision
```

### Contracts

New enum values are add-only. Zod unions tolerate unknown kinds in responses cached by offline clients. Request schemas such as the Advice topic stay strict. Commands (propose, answer, accept, undo, add event, cancel event, correct check-in) are idempotent with device-made UUIDs. New tables need row-level security, export and delete paths, and `HEALTH_DATA_PATHS` entries. Health data stays out of logs, error reports, analytics and AI prompts.

## Alternatives Considered

### Alternative A: A second proposal and accept system next to Adaptations

*   **Pros**: The calendar flow could be built without touching the existing engine.
*   **Cons**: Two systems would write Session revisions. Stale-basis rejection, offline decisions and beta metrics would exist twice and drift apart.
*   **Reason for Rejection**: Rejected by author: one change pipeline only. The Adaptation flow already has the trigger, proposal, accept and stale handling, so new triggers feed it.

### Alternative B: Store meals as revisions

*   **Pros**: Undo would treat Sessions and meals the same way.
*   **Cons**: Meals are already derived from day type, so a revision model adds storage and a second thing to keep in sync.
*   **Reason for Rejection**: Rejected by author: meals stay derived, and undoing an event change cancels the event.

### Alternative C: Free text parsed by the AI

*   **Pros**: The user could say anything and the AI would interpret it.
*   **Cons**: It breaks "rules own the numbers", ticket 30 (no free text to the AI) and the rule that health data stays out of prompts. Greek and English recall would be unpredictable.
*   **Reason for Rejection**: Rejected by author: typed text maps through a deterministic matcher to a closed option the user confirms. The raw text stays a private note.

### Alternative D: Tournament as a new planner

*   **Pros**: Could model peaking and taper directly.
*   **Cons**: A second planner next to the existing placement, Deload and recovery rules. It conflicts with "never increase load" and needs physio review before it is safe.
*   **Reason for Rejection**: Rejected by author: a tournament is a dated hard Activity first. Taper comes later as a Deload variant.

### Alternative E: Per-day API calls for Month

*   **Pros**: No new endpoint.
*   **Cons**: About 42 requests per Month open, slow on mobile and offline, and hard to cache.
*   **Reason for Rejection**: Rejected by author: one capped range read where the server builds the day cells.

### Alternative F: Keep the slider next to the calendar

*   **Pros**: Less change to existing screens and tests.
*   **Cons**: Two competing views of the same Sessions, and the slider was found messy and unhelpful.
*   **Reason for Rejection**: Rejected by author: the calendar replaces the slider.

### Alternative I: A separate `calendar_event` table

*   **Pros**: Events could carry their own fields.
*   **Cons**: It duplicates what a planned Activity already holds, and the existing "unplanned hard Activity moves the Session" rule and Load code would need a second path.
*   **Reason for Rejection**: Rejected by author: an Event is a planned Activity, and a small `activity_cancel` table covers removal.

### Alternative G: Update a Check-in row in place to correct sleep

*   **Pros**: One row per day, simple to read.
*   **Cons**: Breaks the append-only rule, loses history, and needs new database permissions and a migration. A past proposal could no longer be explained from the value it used.
*   **Reason for Rejection**: Rejected by author: a correction adds a new Check-in row and the newest row per date wins.

### Alternative H: A separate `checkin_correction` table

*   **Pros**: Keeps the original row and a clear audit trail.
*   **Cons**: Adds a table, a migration and a merge step on every Check-in read.
*   **Reason for Rejection**: Rejected by author: the correction row in the same table gives the same history with less machinery.

## Detailed Implementation Plan

The epic is split into tickets 33 to 45, numbered in build order. Paths follow the repo's folder shape (`components/`, `composables/`, `utils/`, `enums/`, `types.ts`, `config.ts`, `index.ts`). Each exported function is its own file with a test next to it. A closed set of values is a string enum in `enums/`. Every string exists in EN and EL. Migrations continue from `0022_llm_call_advice_purpose.sql`. Every migration needs Vang's sign-off. Migration file names are proposals, because Drizzle also writes `meta/_journal.json` and snapshots. New file names are proposals too. Existing files named under Modify were checked to exist.

**Build order:** 33 to 44 in number order. Ticket 45 (redesign by tokens) can run any time after 37. Tickets carry plain two-digit numbers because `scripts/tickets.sh` reads only those. Each ticket below has a "Blocked by" line for `scripts/tickets.sh` and its acceptance boxes. Each ticket that adds a request also adds its fake service for the dev web app (patterned on `create-fake-adaptations.ts`, `create-fake-checkins.ts` and `build-fake-program.ts`), the wiring in `packages/app-core/src/create-services.ts` and `create-app-mediator.ts`, and its API fixtures in `apps/api/test/support/`. Every new route adds an `ApiPath` entry in `packages/contracts/src/enums/api-path.ts`, `app.ts` wiring and a `RouteLabel` (see `docs/observability.md`), and every new table hangs off `app_user` so `safety/delete-user.ts` cascades to it and `safety/export-user-data.ts` exports it. Health-bearing routes are added to `HEALTH_DATA_PATHS` in `apps/api/src/safety/config.ts`, which `apps/api/test/consent-withdrawal.test.ts` iterates.

### Ticket 33: Decisions and glossary (docs only)

*   **Blocked by**: none.
*   **Acceptance**:
    *   [ ] `GLOSSARY.md` defines Calendar, Event, Scope, Option, Like, Training style, Change set, Undo, Correction and the question step's name.
    *   [ ] The spec records every reversal.
    *   [ ] Tickets 34 to 45 exist with these boxes.

#### 1. `GLOSSARY.md` (Modify)

*   **Proposed Changes**: Define Event as a planned Activity with a calendar identity (not a separate concept). Add the other terms above. Name the question step so it does not collide with Check-in, Screening or Stop flag. Align the Check-in value names with the stored columns (sleep, soreness, energy). Capitalise Program.

#### 2. `.scratch/mvp-build/spec.md` (Modify)

*   **Proposed Changes**: Record the reversals of "whole plan is Phase B", "no free text to the AI" (now: a deterministic matcher, with the text kept as a private note), "event prep out of MVP" and "never increase load" (now: event prep within a cap). Record the multi-week generator, Events as planned Activities with cancel rows, the correction row, and "cancelling a started Session records nothing".

#### 3. `.scratch/mvp-build/issues/33-decisions-and-glossary.md` and the other ticket files (Create)

*   **Proposed Changes**: One file each, named `33-...` to `45-...`, in the tracker format of `docs/agents/issue-tracker.md`. The beta-users ticket is separate, marked Phase B, with no dependency.

#### 4. `docs/mvp-plan.md` (Modify)

*   **Proposed Changes**: Link the decision records and the reversals.

### Ticket 34: Multi-week generator

*   **Blocked by**: 33. Edits `generate-week.ts` before ticket 43 does.
*   **Acceptance**:
    *   [ ] A new Program stores 4 weeks of Sessions, rules-only.
    *   [ ] Running the generator twice creates no duplicates.
    *   [ ] Weeks that cross a Block boundary create Block N+1 with the Emphasis chosen as `start-block-week.ts` chooses it today.
    *   [ ] `readProgram` still returns the current week, defined as the week containing today. `readProgramWeeks(from, to)` returns stored weeks.
    *   [ ] A later Block hides the weeks of an earlier Block that start on or after it (a repeated week or restarted Block).
    *   [ ] Started and past weeks are never changed.

No migration is expected: the existing unique keys `block_program_position` and `session_block_date_revision` already make creation idempotent. If implementation finds a missing column, it needs its own sign-off.

#### 1. `packages/domain/src/utils/generate-weeks-ahead.ts` and `.test.ts` (Create)

*   **Proposed Changes**: Pure function. Calls `generateWeek` once per week with the right `weekInBlock` and `startsOn`, and chooses Emphasis for the next Block with `chooseEmphasis`. Returns the same weeks for the same inputs. Rules-only: no AI picks, so it needs no AI calls and works with `AI_PROVIDER` unset.

#### 2. `packages/domain/src/config.ts` (Modify)

*   **Proposed Changes**: `WEEKS_AHEAD = 4` and `TOP_UP_BELOW_WEEKS = 3` (top up when fewer than this many future weeks remain).

#### 3. `apps/api/src/program/store-week.ts` (Modify)

*   **Proposed Changes**: Take the Block and its position as arguments instead of always using `FIRST_BLOCK_POSITION`. Insert with `ON CONFLICT DO NOTHING`.

#### 4. `apps/api/src/adaptations/start-block-week.ts` (Modify)

*   **Proposed Changes**: Share the Block-boundary logic with the generator, so one code path creates Block N+1.

#### 5. `apps/api/src/program/generate-ahead.ts` and `.test.ts`, `read-program-weeks.ts` and `.test.ts` (Create)

*   **Proposed Changes**: `generate-ahead` reads inputs, calls the domain function and stores the missing weeks inside `lockUser`. `read-program-weeks` returns stored weeks for a date range. A null result from `generateWeek` leaves a gap that the next top-up retries. Future weeks store the `inputsHash` of the inputs at creation.

#### 6. Top-up triggers: `apps/api/src/sessions/finish-session.ts`, `apps/api/src/program/create-program.ts` (Modify), and the app-open call in `routes/program-routes.ts`

*   **Proposed Changes**: Top up after a Session finishes, after a Program is created, and from an explicit "top up" call made when the app opens. Never inside a GET.

#### 7. Regeneration of unstarted weeks (moved to ticket 47)

*   **Proposed Changes**: Regenerating unstarted future weeks when the profile, Screening or a stop flag changes needs a rule for weeks whose Session count differs and for exercises that change under the person. It is its own ticket (47), blocked by this one.

#### 8. Callers of the current week (verify and Modify where needed)

*   **Proposed Changes**: `read-current-week.ts` selects by date. Check `adaptations/accept-adaptation.ts` (stale-basis), `read-adaptation-context.ts` (`weekStartsOn`, `weekInBlock`), `read-adaptation-sessions.ts`, `create-program.ts`, `read-program-history.ts`, `safety/export-user-data.ts`, `routes/program-routes.ts`, `packages/contracts/src/program-schema.ts`, `user-export-schema.ts`, and the app-core `get-program` handler with its cache key. Each is either Modified or recorded in the ticket as "unchanged, verified". The `session.revision` and `supersedes_id` chain works per Session, so it needs no change across weeks.

### Ticket 35: Calendar read model and route

*   **Blocked by**: 34.
*   **Acceptance**:
    *   [ ] `GET /calendar?from&to` returns one cell per day.
    *   [ ] A range over 42 days returns a 400 with its own error code.
    *   [ ] No health values reach logs.
    *   [ ] The route has a stable `RouteLabel`.

Cell shape: date, day type, Session summary (id, focus, minutes, status) or none, activities (id, kind, planned, cancelled), meal-day summary (day type), and `poorCheckin` (true when `isPoorCheckin` holds for that date's latest Check-in).

#### 1. `packages/domain/src/utils/build-calendar-cells.ts` and `.test.ts`, `types.ts` (Create / Modify)

*   **Proposed Changes**: Pure function that builds the cells from stored weeks, Activities and Check-ins.

#### 2. `apps/api/src/calendar/` (`read-calendar.ts`, `types.ts`, `index.ts`, tests) and `apps/api/src/routes/calendar-routes.ts` (Create)

*   **Proposed Changes**: Validates the range, reads in one pass, returns cells. Wired in `app.ts`.

#### 3. `packages/contracts/src/calendar-schema.ts`, `index.ts`, `enums/api-path.ts` (Create / Modify)

*   **Proposed Changes**: Zod schema for the range response and the `ApiPath` entry.

#### 4. `packages/app-core/src/handlers/get-calendar.ts` (Create); `enums/request-type.ts`, `create-app-registry.ts`, `config.ts` (Modify); a `get-calendar` case in `handlers/program.test.ts`-style test files (Modify)

*   **Proposed Changes**: A `GetCalendar` request. Offline policy: cache the current week only, online only otherwise.

#### 5. `docs/observability.md` (Modify)

*   **Proposed Changes**: Add the route label and the allowlisted fields.

### Ticket 36: Calendar UI (Day, Week, Month)

*   **Blocked by**: 35.
*   **Acceptance**:
    *   [ ] Day, Week and Month render from the read model.
    *   [ ] Month shows dots only.
    *   [ ] A Playwright journey opens each view in EN and EL.

#### 1. `apps/web/src/features/calendar/` (Create)

*   **Proposed Changes**: `components/` (`CalendarContainer.vue`, `DayView.vue`, `WeekView.vue`, `MonthView.vue`, `DayCell.vue`), `composables/useCalendar.ts`, `enums/calendar-view.ts`, `types.ts`, `config.ts`, `index.ts`, with tests. `DayView` wraps the existing `TodayContainer.vue` and `WeekView` wraps `WeekContainer.vue`, so no third week concept appears.

#### 2. `apps/web/src/pages/CalendarPage.vue` (Create); `apps/web/src/router.ts`, `enums/route-path.ts`, `route-name.ts`, `tab-id.ts`, `tab-icons.ts`, `App.vue` (Modify)

*   **Proposed Changes**: Calendar becomes a route and a tab beside Meals and Progress.

#### 3. `packages/i18n/src/locales/en.json` and `el.json` (Modify)

*   **Proposed Changes**: Calendar labels, view names, empty states. Needs Vang's sign-off on the Greek copy.

#### 4. `apps/web/e2e/calendar.spec.ts` (Create)

*   **Proposed Changes**: Journey: open Day, Week and Month in EN and EL.

### Ticket 37: Remove the Session slider and merge Today

*   **Blocked by**: 36.
*   **Acceptance**:
    *   [ ] `/session` and the Session tab are gone. (The merge of Today into the Day view, with `/today` redirecting, is ticket 48.)
    *   [ ] `SessionDetail` (`/session/:id`) still works.
    *   [ ] The app builds, typechecks and passes its tests with no reference left to the removed files.

#### 1. Delete: `apps/web/src/features/program/components/SessionsTabContainer.vue`, `SessionSlide.vue`, `composables/useSessionsTab.ts` and its test, `apps/web/src/pages/SessionPage.vue`, `apps/web/src/dev/demos/BottomNavDemo.vue` (only the Session entry)

*   **Proposed Changes**: Remove the slider and its page. The `Carousel` in `packages/ui` stays because Meals uses it (`MealDayList.vue`).

#### 2. Modify: `apps/web/src/features/program/index.ts`, `types.ts` (remove `SessionSlideProps`), `router.ts`, `enums/route-path.ts`, `route-name.ts`, `tab-id.ts`, `config.ts` (`UNGATED_ROUTES`), `tab-icons.ts`, `tab-icons.test.ts`, `create-safety-guard.test.ts`

*   **Proposed Changes**: Remove references, keep the `SessionDetail` route, and make `/today` redirect to the Day view. Keep the `/` redirect pointing at the Calendar.

#### 3. E2E and baselines: `apps/web/e2e/session-tab.spec.ts` (Delete), `today-progress.spec.ts` and `greek-journey.spec.ts` (Modify, `/session` becomes the calendar), `visual.spec.ts` (Modify, replace the `/session` shot), the 8 `session-*` snapshots (Delete), new calendar snapshots (Create). `ui-kit-carousel.spec.ts` stays untouched.

### Ticket 48: Merge Today into the Calendar's Day view

*   **Blocked by**: 37.
*   **Why split**: about twenty e2e specs assert the `/today` URL and six exits (onboarding, reveal, safety, stop flags, install guide, push notification) send people there, so folding Today in is its own change. Ticket 37 only removes the Session slider and tab, and gives the Calendar the plan advice and Session advice buttons the slider had.
*   **Acceptance**: the Day view of today shows everything Today shows; `/today` redirects to the Calendar, which opens on the Day view; the Today tab is gone; the specs and baselines move with it.

### Ticket 38: Change set, undo and Check-in correction

*   **Blocked by**: 33.
*   **Acceptance**:
    *   [ ] Accepting an Adaptation writes one change set.
    *   [ ] Undo creates a compensating Session revision.
    *   [ ] Undo is rejected, with its own error code, when a Session in the set has logged sets, was finished, was changed by a newer change set, or is past the undo window.
    *   [ ] A Check-in correction adds a row and supersedes proposals built on the old value.
    *   [ ] Export and delete keep every Check-in row.

#### 1. `apps/api/drizzle/0023_change_set.sql` and `apps/api/src/db/schema.ts` (Create / Modify)

*   **Proposed Changes**: `change_set` (id, user_id, trigger, scope, rule_ids, rules_version, inputs_hash, created_at), `change_set_item` (change_set_id, kind, ref_id, sequence), and `change_set_undo` (id, change_set_id unique, user_id, created_at). All three are insert-only, with policies for insert and select on the user's own rows, like `activity`. "Undone" is derived from a row in `change_set_undo`. Needs Vang's sign-off.

#### 2. `packages/domain/src/config.ts` (Modify), `packages/domain/src/utils/invert-adaptation.ts` and `.test.ts` (Create)

*   **Proposed Changes**: `UNDO_WINDOW_HOURS = 48`. The pure function builds the inverse of an applied Adaptation.

#### 3. `apps/api/src/adaptations/accept-adaptation.ts` (Modify)

*   **Proposed Changes**: Write the change set and its items in the same transaction as the revisions. Log only the change set id and rule ids.

#### 4. `apps/api/src/change-sets/` (`undo-change-set.ts`, `read-change-sets.ts`, `types.ts`, `index.ts`, tests) and `routes/change-set-routes.ts` (Create)

*   **Proposed Changes**: Undo inserts the compensating revision and any cancel rows (Ticket 40) in one transaction, last in first out.

#### 5. `apps/api/src/checkins/latest-checkin-per-date.ts` and `.test.ts` (Create); `read-adaptation-context.ts`, `reminders/has-checkin-on.ts`, `invites/is-active-person.ts` (Modify); `checkins/read-latest-checkin.ts` (verified: already orders by `date desc, submitted_at desc`); `safety/export-user-data.ts` (verified: keeps every row)

*   **Proposed Changes**: SQL `DISTINCT ON (date)` ordered by `submitted_at desc`. The three listed readers use it. Export and delete keep every row.

#### 6. `apps/api/src/checkins/correct-checkin.ts` and `.test.ts`, `routes/checkin-routes.ts` (Create / Modify), `packages/contracts/src/checkin-schema.ts` (Modify)

*   **Proposed Changes**: `POST /checkins/correct` with the same body as a first submit (id, date, sleep, soreness, energy). It requires an existing Check-in for that date, within `CHECKIN_CORRECTION_DAYS = 7` (domain config). It inserts a new row and calls `refreshAdaptations`. A Check-in suggestion is raised on one Check-in's id, so one whose Check-in is no longer the latest of its day stops standing (`isAdaptationSupported`) and cannot be accepted; the stale-basis rule alone would not catch it, because a correction changes no Session. No migration.

#### 7. Client: `packages/app-core/src/handlers/undo-change-set.ts`, `correct-checkin.ts`, `get-change-sets.ts` (Create); `request-type.ts`, `create-app-registry.ts` (Modify); `apps/web/src/features/change-history/` (Create); `apps/web/src/features/checkin/` (Modify); fakes and fixtures

*   **Proposed Changes**: Undo button on the change card, correction action on the Check-in. Both queue offline and replay safely by id.

### Ticket 39: Low sleep and low energy suggestions

*   **Blocked by**: 38.
*   **Acceptance**:
    *   [ ] A low Check-in value (sleep or energy at or below 2) shows an optional card at most once per Check-in; a poor Check-in replaces it with its own single card.
    *   [ ] A single low sleep or energy answer lightens the Session like a poor Check-in does, never harder.
    *   [ ] A Correction raises a new suggestion from the corrected answers, and one built on a replaced Check-in stops standing.
    *   [ ] API-seam tests cover a low sleep value and a low energy value.

Built as `LowSleep` and `LowEnergy` in `AdaptationRule`, `lowCheckinRule` (sleep first), `proposeCheckins`, `isAdaptationSupported`, migration `0024` (widens `adaptation_rule_valid` and `change_set_trigger_valid`) and the reason strings. `POOR_CHECKIN_SCORE` is the "low answer" value, so there is no new constant. The question flow this section was first written with moved to ticket 49.

### Ticket 49: Change questions flow

*   **Blocked by**: 39, 38.
*   **Acceptance**:
    *   [ ] An Event (or, until Events exist, a logged Activity) starts a bottom-sheet question flow whose first question is the Scope, and it ends in an accept.
    *   [ ] A typed idea is mapped to a confirmed Option or to "pick one"; pain, injury or illness wording gets the fixed safe reply.
    *   [ ] The flow works with `AI_PROVIDER` unset.
    *   [ ] API-seam tests cover a padel Activity, a typed idea and the safe reply.

First question: "How far should this change reach?" with options "Today only" and "This week" (the Program option arrives in ticket 44). First intents for the matcher: move this Session to a named weekday, make today lighter, keep as planned. EN and EL weekday names and phrases are config data.

> **As built (ticket 49).** The flow is stateless and needs no migration: the sheet reads the Options for a pending unplanned-Activity suggestion (`GET /adaptations/{id}/options`), maps a typed idea (`POST /adaptations/{id}/idea`, read and forgotten) and accepts with `optionId`. `change_proposal`, `change_note`, `negotiateScope` and `reconcileAfterAccept` below were not built (see the ticket notes for why). Events (ticket 40) will start the same sheet.

#### 1. (not built) `apps/api/drizzle/0025_change_flow.sql` and `schema.ts`

*   **Proposed Changes**: `change_proposal` (id made on the device, user_id, trigger, trigger_ref, scope, state in asking/proposed/accepted/dismissed, answers, inputs_hash, created_at) and `change_note` (id, change_proposal_id, user_id, body, created_at), the private note for a typed idea. Both are health data, with RLS, export and delete. Needs Vang's sign-off.

#### 2. `packages/domain/src/utils/` (`negotiate-scope.ts`, `reconcile-after-accept.ts`, `match-typed-idea.ts`, `detect-health-wording.ts`, each with a test) and `enums/` (`change-question-id.ts`, `change-option-kind.ts`) and `data/change-questions.ts` (Create)

*   **Proposed Changes**: The scope negotiator returns the smallest scope the rules allow (Stop flag, Limited mode and Screening veto) and the user can only narrow it. `detect-health-wording.ts` is a new domain detector for pain, injury and illness wording with its own EN and EL word list, reviewed by Vang. It cannot import the API-side `find-advice-problem.ts`.

#### 3. `apps/api/src/adaptations/refresh-adaptations.ts` and `read-adaptation-context.ts` (Modify), `apps/api/src/change-flow/` (`start-change.ts`, `answer-change.ts`, `read-change.ts`, `save-note.ts`, tests) and `routes/change-flow-routes.ts` (Create)

*   **Proposed Changes**: `refreshAdaptations(tx, userId, now, trigger?)` takes an optional event trigger. The context includes the answers. The flow state lives in `change_proposal`, and accept uses the existing Adaptation path.

#### 4. `apps/web/src/features/change-flow/` (Create), `packages/app-core/src/handlers/` (`start-change.ts`, `answer-change.ts`, `get-change.ts`), `request-type.ts`, `create-app-registry.ts` (Create / Modify)

*   **Proposed Changes**: Bottom sheet (the existing `Sheet`) with questions, option buttons, "something else" as a typed idea with a confirm step, accept and undo. Requests queue offline except the typed-idea note, which is online only.

#### 5. `packages/i18n/src/locales/en.json` and `el.json` (Modify)

*   **Proposed Changes**: Questions, options, reasons and the safe reply, in wellness wording only. Needs Vang's sign-off.

### Ticket 40: Events

*   **Blocked by**: 35, 49.
*   **Acceptance**:
    *   [ ] A user can add a padel game, a competition or a tournament as a planned Activity, including one more than a day ahead.
    *   [ ] Cancelling adds a cancel row, and Load and Adaptations skip a cancelled Activity.
    *   [ ] Adding an event opens the ticket 49 flow.
    *   [ ] Playing an event writes the played Activity through the existing path.

Mapping: padel becomes the Padel sport at hard intensity; a competition or tournament becomes a hard Activity; "other" asks for the sport.

> **As built (ticket 40).** Migration `0027_activity_events.sql`: `activity.source` gains `event`, `activity.event_kind`, and `activity_cancel` (activity id, `reason` of `cancelled` or `played`). An Event is stored with `planned = false`, so the unplanned-Activity rule raises the suggestion; Load reads played Activities only. See the ticket notes.

#### 1. `apps/api/drizzle/0025_activity_cancel.sql` and `schema.ts` (Create / Modify)

*   **Proposed Changes**: `activity_cancel` (id made on the device, user_id, activity_id, created_at), unique on `activity_id` so each Activity is cancelled at most once. RLS: insert and select own rows. Needs Vang's sign-off.

#### 2. `packages/domain/src/enums/event-kind.ts` and `utils/event-to-activity.ts` with a test (Create)

*   **Proposed Changes**: `EventKind` (padel, competition, tournament, other) and the mapping to sport and intensity.

#### 3. `apps/api/src/activities/log-activity.ts` and the file that defines `MAX_ACTIVITY_FUTURE_DAYS` (Modify), `cancel-activity.ts` and `.test.ts`, `routes/activity-routes.ts` (Create / Modify)

*   **Proposed Changes**: Allow planned events up to `MAX_PLANNED_EVENT_DAYS = 365` ahead. Keep the 1-day limit for played Activities. Adding or cancelling calls `refreshAdaptations`.

#### 4. `apps/api/src/activities/read-load-entries.ts`, `adaptations/read-adaptation-context.ts` (Modify)

*   **Proposed Changes**: Skip Activities with a cancel row. Verify that `hard-activity-dates.ts` and `hard-days.ts` need no change, because a planned hard Activity already feeds the "move" rule.

#### 5. `packages/contracts/src/activity-schema.ts` (Modify), `packages/app-core/src/handlers/cancel-activity.ts` (Create), `request-type.ts`, `create-app-registry.ts` (Modify), `apps/web/src/features/calendar-event/` (Create)

*   **Proposed Changes**: Add and cancel requests, queued offline and replay-safe. The add-event bottom sheet opens the ticket 49 flow.

### Ticket 41: Advice topics for day, week and event

*   **Blocked by**: 39.
*   **Acceptance**:
    *   [ ] A day, week and event can each open the Advice chat with that item as context.
    *   [ ] The answer can carry option buttons that enter the ticket 49 flow.
    *   [ ] A test shows no health value reaches the AI prompt.

#### 1. `packages/contracts/src/enums/advice-topic-kind.ts`, `enums/advice-question.ts`, `advice-schema.ts` (Modify)

*   **Proposed Changes**: Add `day`, `week` and `event`. The schema is a strict discriminated union, so it gets the new members. `adviceResultSchema` gains an optional list of option ids. The "tolerant unions" rule applies to cached responses, not to this request schema.

#### 2. `packages/contracts/src/utils/advice-questions.ts` (Modify) and `apps/api/src/advice/describe-advice-topic.ts`, `types.ts`, `apps/api/eval/advice-case-schema.ts` (Modify)

*   **Proposed Changes**: Ready-made questions and descriptions for the new topics, and eval cases.

#### 3. `packages/app-core/src/handlers/advise.ts` (Modify); `apps/web/src/features/advice/components/AdviceButton.vue`, `apps/web/src/features/nutrition/components/MealsContainer.vue`, `apps/web/src/features/session/components/FocusView.vue`, the calendar views (Modify)

*   **Proposed Changes**: Entry points and option buttons.

### Ticket 42: Likes

*   **Blocked by**: 33.
*   **Acceptance**:
    *   [ ] A user can like and unlike foods, exercises and equipment, and sees them in Settings.
    *   [ ] Likes weight selection, dislikes still hard-filter, and safety still wins.
    *   [ ] Likes appear in export and are removed on delete.

> **Scope decision (ticket 42, 2026-11-20).** Ticket 42 ships exercise likes end to end. Food likes and preferred equipment move to ticket 50: foods need the nutrition setup and meal-idea weighting, and equipment has no effect while the engine's equipment is the fixed `DEFAULT_EQUIPMENT`. Likes are a soft tie-breaker in the picker's rank key (after the sport preference), not a numeric `LIKE_WEIGHT`: the rules still own every number and the order stays deterministic. A like and a dislike of one exercise never both stand (saving one removes the other). Migration `0025_exercise_like.sql`; the migrations of later tickets take the next free number.

#### 1. `apps/api/drizzle/0025_exercise_like.sql` and `schema.ts` (Create / Modify)

*   **Proposed Changes**: A table `exercise_like` beside `exercise_dislike` (forced owner RLS, grants `SELECT, INSERT, DELETE`). Needs Vang's sign-off. Profile columns `liked_foods` and `preferred_equipment` move to ticket 50.

#### 2. `packages/domain/src/config.ts` (Modify), `utils/weight-by-likes.ts` and `.test.ts` (Create), `utils/build-pick-spec.ts`, `library-without-dislikes.ts`, `generate-week.ts`, `GenerateWeekInput` in `types.ts` (Modify)

*   **Proposed Changes**: `LIKE_WEIGHT = 2`. Applied in exercise selection and meal-idea selection.

#### 3. `apps/api/src/profile/` (`read-program-inputs.ts`, profile schemas, `profile-routes.ts`) and `apps/api/src/exercise-dislikes/` (Modify), `apps/api/src/exercise-likes/` (Create), `routes/exercise-like-routes.ts`, contracts, app-core handlers, and `apps/web/src/features/exercise-dislikes/`, `features/settings/` (Modify)

*   **Proposed Changes**: Set and read likes end to end, including the nutrition side.

### Ticket 43: Training styles and Olympic lifts

*   **Blocked by**: 42, 34 (edits `generate-week.ts` after 34).
*   **Acceptance**:
    *   [ ] A user can choose a style in onboarding and Settings.
    *   [ ] A weightlifting Program includes snatch and clean and jerk when Screening and Limited mode allow them.
    *   [ ] A calisthenics Program includes pull-ups.
    *   [ ] A pool below `MIN_STYLE_POOL = 3` for a slot falls back to the unstyled pool and says so on the plan.
    *   [ ] Physio has reviewed the Olympic lifts.

Style values: simple gym, CrossFit, calisthenics, weightlifting, Hyrox. Lead-in lifts: hang power clean, hang power snatch, push press, overhead squat.

#### 1. `apps/api/drizzle/0027_training_style.sql` and `schema.ts` (Create / Modify)

*   **Proposed Changes**: `profile.training_style` (nullable text with a check on the values) and `exercise.styles` (text array, default empty). Needs Vang's sign-off.

#### 2. `packages/domain/src/enums/training-style.ts`, `types.ts`, `config.ts` (Create / Modify)

*   **Proposed Changes**: The enum, `MIN_STYLE_POOL`, and the types for `GenerateWeekInput`.

#### 3. `apps/api/src/exercises/data/lower-body.json`, `upper-body.json`, `power-core.json`, `warmup-mobility.json` (Modify) and `apps/api/src/exercises/data/olympic-lifts.json` (Create)

*   **Proposed Changes**: Add `styles` to each exercise. The new file adds snatch, clean and jerk and the lead-in lifts, with EN and EL instructions and progressions, marked as needing Screening and out of Limited mode. The loader reads every `*.json`, so it needs no change. Update `docs/exercise-library-review.md`.

#### 4. `apps/api/src/exercises/to-exercise.ts`, `to-exercise-row.ts`, `types.ts`, `sync-exercise-library.ts`, `packages/contracts/src/exercise-schema.ts` and its test (Modify)

*   **Proposed Changes**: Carry `styles` through.

#### 5. `packages/domain/src/utils/generate-week.ts`, `build-pick-spec.ts`, `plan-focuses.ts` and `apps/api/src/picks/pick-exercises.ts` (Modify)

*   **Proposed Changes**: A style filters the pool and adds a soft weight. Dislikes and safety win.

#### 6. Profile: `profile-answers-schema.ts`, `saved-profile-schema.ts`, `profile-submission-schema.ts`, `apps/api/src/profile/to-saved-profile.ts`, `profile-routes.ts`, `read-program-inputs.ts`; web: `features/onboarding/` step component and `features/settings/` style row (Modify / Create)

*   **Proposed Changes**: Choose and edit a style.

### Ticket 44: Whole-Program reshape and event preparation (last)

*   **Blocked by**: 34, 38, 49, 40.
*   **Needs Vang's sign-off and physio review**, and the load cap value.
*   **Acceptance**:
    *   [ ] With a tournament on the calendar, the user can reshape stored weeks toward its date, sees a diff, and accepts or declines.
    *   [ ] Added load never exceeds `EVENT_PREP_LOAD_CAP`. A stop flag, Limited mode, Screening or Nutrition-off blocks it.
    *   [ ] Accept writes one change set across the weeks, and undo restores them.

> **As built (ticket 44).** `planEventPrep` eases off the three days before a tournament and may add one set to main lifts in the fourteen days before that, up to `EVENT_PREP_LOAD_CAP` (a 10% placeholder awaiting Vang and a physio) of each week's planned sets. The reshape is a Prepare sheet on the Event row with `GET` and `POST /activities/{id}/prep`, one Change set (rule `event-prep`, scope `program`), migration `0028`. See the ticket notes for the deviations.

#### 1. `packages/domain/src/config.ts` (Modify), `utils/plan-event-prep.ts` and `.test.ts` (Create)

*   **Proposed Changes**: `EVENT_PREP_LOAD_CAP` is set by Vang and a physio before this ticket merges. The pure function reshapes affected weeks with a Deload-variant taper, within the cap.

#### 2. `apps/api/src/program/reshape-program.ts` and tests, `routes/program-routes.ts` (Create / Modify)

*   **Proposed Changes**: Builds a draft and a diff of the affected weeks with the multi-week generator. Accept writes one change set.

#### 3. `apps/web/src/features/change-flow/` (Modify), `packages/domain/src/enums/change-scope.ts` (Modify)

*   **Proposed Changes**: Add the "Program" scope and a diff preview.

### Ticket 45: Redesign by tokens

*   **Blocked by**: 37.
*   **Acceptance**:
    *   [ ] The new tokens apply to Today and Week, then Month.
    *   [ ] Approved Greek copy and safety wording are unchanged.
    *   [ ] Visual baselines are rebuilt.

#### 1. `packages/tokens/`, `packages/ui/` components, `apps/web/src/style.css`, `apps/web/e2e/visual.spec.ts` and baselines (Modify)

*   **Proposed Changes**: New colour, type and spacing tokens, chosen from the Runna study in `docs/design/runna-ux-study.md`, in increments.

### Verification Plan

*   **Compilation/Build**: `pnpm build` and `pnpm typecheck`.
*   **Unit Tests**: `pnpm test`. Each new domain function has a test next to it.
*   **Static Analysis & Linting**: `pnpm lint` and `pnpm format:check`. Nx tags keep package boundaries.
*   **API seam tests** (real Hono app and Postgres, fake AI provider, flows with `AI_PROVIDER` unset): fixtures for a tournament, a padel event, a poor Check-in, a sleep correction, an undo, Nutrition-off and a stop-flag-paused user. Domain rules are tested through the API.
*   **app-core**: mediator tests with mock services for each new request.
*   **E2E**: one journey per ticket where it applies: calendar views (36), add padel and accept (39 and 40), undo and correct sleep (38), reshape (44), each in EN and EL.
*   **Safety**: Vang's explicit sign-off note in every PR for migrations, copy, AI prompts and validators, the health-wording detector, tournament and event-prep rules, Olympic lifts, and Limited-mode and stop-flag vetoes.
*   **Test Coverage Requirement**: Every new exported function has a test, and every acceptance box in its ticket is ticked before the ticket is marked done.

--------------------------------------------------------------------------------

<!-- Provenance: Indicates initial structural drafting via EGM. -->

*Drafted with EGM*
