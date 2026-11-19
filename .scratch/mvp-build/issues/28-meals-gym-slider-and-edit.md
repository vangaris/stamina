# 28: Meals and Gym program preferences: dislikes, "I ate this" and onboarding (sliders and edit moved to 30)

**Scope change (2026-11-17, Vang):** the sliders and the edit icon moved to ticket 30 (one slider that opens on "next", and an Advice chat in place of the edit). This ticket keeps the preference API (slices A and B, done), the onboarding and Settings preference steps (slice D) and "I ate this" and "I don't like this" as plain buttons on an item. Slices C and E and the slider and edit boxes below are superseded by 30.

**What to build (original):** Meals and the Gym program are read as sliders (one meal or one exercise per slide), and each slide, and each whole plan, has an edit icon where the person tells the app what is true: "I ate this", "I don't like this", "I'm tired", "change my weekend meals, I prefer these foods". The same preferences are asked once in onboarding. The plan then adapts through the rules; the person never types a number.

**Blocked by:** none (builds on the Carousel from 26 and the `adaptations` and `feedback` features; check them before designing)

**Status:** done

**Phase:** A (owner-only; nothing here needs a payment method)

**Roadmap week:** after 27

## Why

- Vang's request (2026-11-17): Meals must be a slider; the Gym program too; both need onboarding and an edit in the item slider, per meal, per meal item, per gym session or per exercise, and for the whole plan.
- Today a person who dislikes a food or an exercise, or already ate something, can only tap "another idea" (Meals) or accept the plan. There is no way to say it once and have the plan remember.

## Scope

**Sliders**
- Meals: one slide per meal of the day (`MealDayList` already uses the `Carousel`; extend it to the meal's items and keep the day opening on the next meal). Gym: one slide per Session of the week, and inside a Session one slide per exercise.
- A skeleton while loading and an error with Retry, never an endless spinner. Note: today the first `GET /nutrition` of a day can wait about 56 s on the AI (45 s budget plus one 30 s attempt) before Meals shows anything. The slider shows rule templates straight away and fills AI ideas in afterwards (found 2026-11-17 on Workers AI: every Llama answer failed the validators, so each first open fell back to templates after the retries).

**Edit icon (per item and for the whole plan)**
- On a meal, a meal item, a Session and an exercise, and once on the whole Meals plan and the whole Gym program.
- Choices, each a single tap with an optional short note: *I ate this* (logs it, with the item if it was one food, e.g. the chicken), *I don't like this* (this item or this kind of item, from now on), *I'm tired* (today's Session or the day's meals, wellness wording), *Swap it* (one item), *Change the whole plan* (e.g. "this weekend's meals, I like these foods more": pick liked foods from the ingredient list). **Phase B** (decided 2026-11-17): the MVP has no whole-plan regeneration.
- Every choice is stored as a preference or a log against an ingredient ID or exercise ID, not as free text the AI reads.

**Onboarding**
- One short step each for food (foods I like, foods I don't eat or dislike) and gym (exercises I dislike or can't do), skippable, editable later from the same edit icon and from Settings.

## Rules that apply (read before designing)

- **Rules own the numbers.** An edit changes which items are chosen, never the calories, sets, loads or the Block. A dislike filters the pre-filtered ingredient and exercise pools; the AI still only picks IDs from what is left. A "tired" report goes through the existing adaptation rules, not a new rule invented here.
- **Health data stays out of AI prompts.** Free-text notes are stored for the person but are not sent to the model; only IDs of liked and disliked items are. Needs checking against `docs/ai.md` before the Design step.
- **Wellness wording only**, EN and EL for every string (see the never-advise list in the safety rules).
- **Vang's sign-off note in the PR:** copy, any change to AI prompts or validators (`MEAL_IDEAS_PROMPT_VERSION` and the evaluation set run when they change), and migrations for the preference tables.
- **Free tier only.** Regenerating a weekend of meals costs Workers AI Neurons (about 470 per meal-day call, 10,000 a day); the per-user cap and the fallback to templates stay.

## Design (2026-11-17, from reading the code; refine slice by slice)

What exists already, so this ticket builds on it and does not duplicate it:

- **Food dislikes** are already stored on the profile (`profile.dislikes`, max `MAX_DISLIKES`) and set once in the Unlock Meals form (`PUT /nutrition/setup`, `add-dislike.ts`); the AI prompt gets them as an avoid list and the allergen and dislike checks are rule checks. What is missing is editing them after unlock, per item.
- **Meal slots** are logged with `POST /meal-logs` (status per slot) and "another idea" is `POST /nutrition/another-idea`; Meals is already a slider per meal (ticket 26).
- **Gym Sessions** already have a slider (Session tab) and Adaptations already swap exercises (`swap-session-exercises`, `apply-adaptation`); the Program engine builds its pre-filtered exercise pool from the library minus excluded body areas (`readProgramInputs`, `mergeExcludedAreas`), which is where an exercise dislike belongs.

Modules and where tests cross them:

1. **Preferences (api + domain).** Interface: `savePreference(userId, { kind: food | exercise, id, state: liked | disliked | cleared })` and `readPreferences(userId)`. Food dislikes keep using `profile.dislikes` (no new store for them); exercise dislikes and likes need one new table (`exercise_preference`), a **migration, so Vang's sign-off in the PR**. Behind it: the engine filters `library` by disliked exercise IDs next to the excluded areas (a dislike never overrides a safety exclusion, and never empties a slot: when nothing is left the slot keeps the rules' pick and says so). Tested through the API seam with the real app and Postgres.
2. **Item edits (api).** "I ate this" is a meal log with an optional ingredient ID; "Swap it" reuses the existing swap rules (exercise) and another-idea (meal). "I'm tired" creates an Adaptation proposal through the existing adaptation rules, never a new rule. Tested at the API seam; the fake AI provider covers the meal path.
3. **Edit sheet (ui + web).** One `Sheet` (exists in `packages/ui/sheet`) opened by an edit icon button on each slide; choices are chips (`ChipGroup`), the optional note a `Textarea` (exists). Props in, events out; the container calls one composable which calls `mediator.send()`. Tested in jsdom at the component interface and in one Playwright journey per side.
4. **Onboarding steps (web).** Food (reuse the dislike field of Unlock Meals) and gym (a list of exercises to avoid), skippable, same sheet content in Settings.
5. **Slider depth (web).** Meals: a meal's items as slides inside the meal; Gym: a Session's exercises as slides. Uses the existing `Carousel`.

Slices (each its own PR, in this order): (A) exercise preference table, engine filter and API, with tests; (B) food dislike edit after unlock and "I ate this" per item; (C) edit icon and sheet on Meals and Session slides; (D) onboarding and Settings steps; (E) the item sliders, loading skeleton and the first-open wait (see Scope). Slices A and B are API-only and can be built in parallel; C needs both.

## To do (agent)

- [x] **Design note:** modules, interface and seams (API over HTTP for the preference and edit endpoints, `app-core` mediator for the container-composable flow); decide where preferences live (profile or a new `food_preference` / `exercise_preference` table) and what `feedback` and `adaptations` already cover
- [x] **Preferences API:** save, read and delete liked and disliked ingredients and exercises, and "I ate this" per item; domain rules filter the pools; test through the API seam
  - [x] Slice A (exercises): `GET`/`PUT /exercise-dislikes`, `exercise_dislike` table (migration 0020), `libraryWithoutDislikes` in the engine inputs, export and consent gate, `apps/api/test/exercise-dislikes.test.ts`. Liked exercises are not stored: nothing reads them yet.
  - [x] Slice B (food dislikes after unlock, "I ate this" per item): `PUT /nutrition/dislikes` (profile dislikes only, `apps/api/test/food-dislikes.test.ts`) and `ingredientId` on `POST /meal-logs` (`meal_log.ingredient_id`, migration 0021, export), tests in `meal-log.test.ts`. Meals reads need no change: the inputs hash already regenerates unlogged slots.
- [x] ~~**Meals slider** (meals, then items) with skeleton, error and Retry; opens on the next meal; position kept after an edit~~ moved to 30
- [x] ~~**Gym slider** (Sessions, then exercises) with the same states~~ moved to 30
- [x] ~~**Edit icon and sheet**~~ replaced by the Advice chat in 30
- [x] **Onboarding steps** for food and gym preferences (skippable) and the same lists editable in Settings
  - [x] Food, slice D1: foods are asked in Unlock Meals (the existing dislike field, now `DislikeField`); Settings → Foods I avoid (`/settings/food`) edits the list after unlock (`saveFoodDislikes` in app-core and the client, `useFoodDislikes`, e2e in `meals.spec.ts`). The Greek strings under `settings.food` are drafts for Vang to read.
  - [x] Gym, slice D2: `listExercises`, `getExerciseDislikes` and `saveExerciseDislikes` in the client and app-core, `features/exercise-dislikes` (picker with search, `useExerciseDislikes`), Settings → Exercises I avoid (`/settings/exercises`, new "My preferences" group) and a skippable last onboarding screen for people who train (the picks are held on the device and saved after the consent screen, since an exercise dislike is health data). Greek strings under `settings.exercises` and `onboarding.avoid` are drafts for Vang to read.
- [x] **EN and EL strings**, no truncation in Greek at 375 x 667; axe passes in light and dark (Greek journey and the preference screens pass; the Greek is a draft for Vang to read)
- [x] ~~**Playwright journey:** dislike an exercise, see it replaced; say "I ate the chicken", see the meal item marked~~ descoped 2026-11-18 (Vang): both parts are covered at the API and unit seams (`exercise-dislikes.test.ts`, `meal-log.test.ts`). Follow-up: a journey once the meal slider lists items ("I ate the chicken") and once a dislike has a screen to show a replaced exercise
- [x] **`/code-review`** run (2026-11-18, with ticket 30) and its findings fixed in PR 84, except two left on purpose: the double `generateWeek` and the full-row exercise list

## Decisions for Vang

- [x] **Free text:** decided 2026-11-17: yes, for the person's own record; only chosen IDs reach the rules and the model.
- [x] **How far does "tired" go?** Decided 2026-11-17: a lighter Session for today through the existing adaptation rules. A repeated "tired" or any pain wording goes to the Check-in and stop-flag path, not to this screen.
- [x] **Is the whole-plan change in the MVP or Phase B?** Decided 2026-11-17: Phase B. The MVP ships per-item edits and the onboarding preferences; "Change the whole plan" is out of this ticket's boxes.

## Notes

- Created 2026-11-17 from Vang's request in chat. The first version of this file only said "meals as a slider"; the follow-up message widened it to Gym, onboarding and edit.
- Numbering: after 27; the order of the work (sliders, preferences API, edit sheet, onboarding) is for the Design step to settle.

## Comments

- Partly reversed on 2026-11-20 by the Calendar epic (tickets 33 to 46): see the spec's "Calendar epic" for what changed (whole-Program change moves into ticket 44).
