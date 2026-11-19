# 30: One slider that starts at "next", and an Advice chat on every plan item

**What to build:** (1) Meals and the training program are each **one** slider whose first slide is the next meal or the next Session; the separate "Up next" card on Today goes away. (2) Where ticket 28 planned an edit icon, there is an **Advice** icon on the whole plan, a meal, a meal item, a Session and an exercise. It opens a chat modal that already shows what was picked ("This week's meals and training", "Lunch: chicken and rice", "Session 2", "Back squat", "Chicken") and lets the person ask a question about it.

**Blocked by:** none (builds on 26 and on the preference API from 28 slices A and B)

**Status:** done

**Phase:** A (owner-only; nothing here needs a payment method). The only AI that may answer is the free Workers AI provider (`AI_PROVIDER=workers-ai`, see `docs/ai.md`).

**Roadmap week:** after 28

## Why

Vang's request (2026-11-17): Meals and the program need one slider that opens on the next item, so the "next" card is not needed; and the changes ticket (28) should not be an edit but advice: an icon that opens a chat modal with the selection written in it (the week of meals and training, one meal, one Session, one exercise, one food).

## Scope

**One slider**
- Meals: one slider of the day's meals, opening on the next meal; Gym: one slider of the week's Sessions, opening on the next Session. Inside a slide, the meal's items or the Session's exercises are shown, not a second slider unless the design step shows it is needed.
- Remove the "Up next" card on Today; Today keeps what is not a duplicate (the Dashboard cards, water, Check-in). Position is kept after any action; skeleton while loading, error with Retry, never an endless spinner (the 56 s first-open wait of ticket 28 slice E is part of this).

**Advice icon and chat modal**
- Icon button (44 px target, labelled in EN and EL) on the whole plan, a meal, a meal item, a Session, an exercise and a food. It opens a modal chat. The first line is the selection as a chip the person can read ("Lunch · chicken and rice"); they type a question and read the answer.
- The modal reuses `Sheet`/dialog and `Textarea` from the kit; the chat is its own UI-kit component in `packages/ui` (props in, events out).

## Rules that apply (read before designing)

- **Rules own the numbers.** The chat never changes a plan, a load, a set count or a calorie target. It explains and suggests in words; a change still goes through the existing flows (another idea, Adaptations, dislikes, "I ate this").
- **Health data stays out of AI prompts.** The prompt gets only the selection's name and ID, the person's language and the question. Not Screening, Check-ins, stop flags, weight, age, sex, allergens' names or dislikes (an allergen or dislike filters what the chat is told about, it is never sent as a label). Needs checking against `docs/ai.md` and a test that inspects the outgoing prompt, like `test/ai-picks.test.ts`.
- **Wellness wording only**, EN and EL. Every answer goes through the never-advise filter (`findNeverAdviseTerm`, EN and EL); an answer that fails it, or any pain, injury, illness, supplement, dose, medication or eating-disorder wording in the question, gets a fixed safe reply that points to the Check-in and the stop-flag path or to a professional, never an AI answer. The question text is not stored for the AI to read later; if kept for the person it is health data (never logged, in the export, deleted with the account).
- **Phase A.** With `AI_PROVIDER` unset the chat says "Advice is not available right now" in plain words; it never needs a card. Free tier only: a per-user cap and a daily Workers AI Neuron budget, counted in `llm_call`; over the cap the modal says so.
- **Vang's sign-off note in the PR:** the chat prompt and validators (a new prompt version and entries in the evaluation set), the copy, and any migration.

## Design questions for the design step

1. Is the chat one question and one answer (a "Q&A box"), or a short thread? Recommended for the MVP: one question, one answer, then "Ask another", no stored history.
2. Where does the selection come from: a typed `AdviceTopic` (`plan | meal | meal-item | session | exercise | food`, with the item's ID), so the server builds the context from IDs and the client never sends free text about the plan.
3. Endpoint: `POST /advice` with `{ topic, question, locale }`, consent-gated like the other health-data paths; answers `200` text, `422` with why not (unavailable, capped, safe-reply).

## Decisions (Vang, 2026-11-18)

- **Chat shape:** one question, one answer, then "Ask another". No thread, no history.
- **Questions:** ready-made per topic only (no free text reaches the AI). Pain, injury or supplement wording therefore cannot be typed here; the modal points to the Check-in and Stop for anything like that.
- **Stored:** no. The question and the answer are not kept: no table, no export entry, nothing to delete.

## Design (2026-11-18, from reading the AI gateway, the meal and picks prompts and `llm_call`)

Slices, each its own PR: **A** the Advice API (below); **B** the chat modal in `packages/ui`, the app-core request and the Advice icon on each item; **C** the one Meals slider and the one Gym slider, and removing the "Up next" card.

Slice A modules and where tests cross them:

1. **Contracts.** `AdviceTopic` (a discriminated union by `kind`): `plan` (no id), `meal` (`ingredientIds`, 1 to 10 ids the slide shows), `food` (`ingredientId`), `session` (`sessionId`), `exercise` (`exerciseId`). `AdviceQuestion` is a closed enum and `ADVICE_QUESTIONS` maps each topic kind to the questions it offers (plan: why this plan; meal: why this meal, what can I swap; food: what can I swap; session: why this Session, how hard should it feel; exercise: how do I do it, an easier or harder one). The request is `{ topic, question }`; the answer is `{ status: ok, text }` or `{ status: unavailable, reason }` (`not-available`, `capped`, `failed`), never an error status, so the modal always has something to say. A question that the topic kind does not offer is a `400`.
2. **Topic describer (api).** `describeAdviceTopic(db, userId, topic)` turns IDs into names the model may see (ingredient names, the exercise name, a Session's focus and its exercise names; own Session only, under RLS) or `null` for an unknown id (`400`). Nothing about the person goes in: no Screening, Check-in, weight, age, sex, allergen or dislike label. Tested through the API seam.
3. **Advice (api).** `askAdvice(gateway, userId, input)`: fixed instructions plus one JSON data block (locale, topic name and details, the question's fixed intent sentence), one `AiPurpose.Advice` call, one retry while within the cap. The check refuses an answer with a never-advise term (`findNeverAdviseTerm`), a digit (rules own every number), more than `ADVICE_ANSWER_MAX_LENGTH` characters, or no Greek letter for a Greek-language person. A refused or failed answer, an unavailable provider (Phase A) and a capped person all come back as `unavailable`; the person's daily AI calls and the kill switch are the gateway's. Tested with the fake AI provider, including an inspection of the outgoing prompt like `test/ai-picks.test.ts`.
4. **Route and consent.** `POST /advice` under `HEALTH_DATA_PATHS` (consent-gated, listed in the consent sweep). Bodies are never logged or echoed.
5. **Migration 0022.** `llm_call.purpose` gains `advice` in `llm_call_purpose_valid`: **Vang's sign-off note in the PR**, as are the prompt, the validators and the copy.

## To do (agent)

- [x] **Design note:** modules, the `AdviceTopic` contract, the prompt and validators, the seam (fake AI provider in the API tests) and where the UI component sits (see Design above)
- [x] **Advice API (slice A):** `POST /advice` (`apps/api/src/advice`, `test/advice.test.ts`), migration 0022 (`advice` purpose), contracts (`AdviceTopic`, `AdviceQuestion`, `ADVICE_QUESTIONS`), `docs/ai.md` "Advice". Follow-up inside this ticket: add Advice cases to the evaluation set (`apps/api/eval`).
- [x] ~~**Advice API:** `POST /advice` with the topic builder, the question screen for health words (safe reply), the never-advise filter on the answer, the cap and the Phase A unavailable answer; tested through the API seam, including the outgoing prompt~~ done above
- [x] **Chat modal** as a UI-kit component: `packages/ui/advice-sheet` (`AdviceSheet` on `Sheet`, status `Idle | Loading | Answered | Unavailable`, dev-page demo, jsdom tests, axe in each state; focus trap and theme come from `Sheet`)
- [x] **Advice icon** (slice B): `features/advice` (`AdviceButton`, `useAdvice`, app-core `advise`, client `advise`) on the whole plan (Meals header and Session tab header), a meal slide, a Session slide and the exercise in Focus mode; the sheet opens with the selection written in it. The meal item (food) topic is supported by the API but has no place on screen until the item sliders of slice C.
- [x] **One Meals slider** (slice C): the "next meal" card is gone; the day's slider (`MealDayList`) is first on the page, opens on the next meal and each slide now carries the dish with its portions and macros; `Skeleton` (`packages/ui/skeleton`) while loading, the existing error with Retry; the first read asks `GET /nutrition?ideas=stored` (no AI call, answers at once with the stored ideas or the templates) and a second read brings the AI ideas in, so Meals never waits on the model
- [x] **One Gym slider**: the Session tab is the one slider and already opens on the next Session; its loading state is the same `Skeleton`, its error has Retry
- [x] **Remove the "Up next" card** on Today (`NextSessionContainer` and `withoutSessions` deleted); the Session is back in Today's timeline with its Start button; tests updated
- [x] **EN and EL strings** (`advice.*`, the unused `meals.meal.next.*` and `today.upNext` removed); the Greek journey and the UI kit axe run pass in both themes
- [x] **Playwright journey:** done for the plan and a meal in `meals.spec.ts` (selection shown, "not available right now" in the Phase A stack, ask another, close). Descoped 2026-11-18 (Vang): an exercise journey and an answer with a fake provider. Follow-up: add them with a stack that has `AI_PROVIDER` set. The Advice cases are in the evaluation set (`apps/api/eval/cases/advice.json`, 2026-11-18). The pain-question safe reply no longer applies: no free text can be typed.
- [x] **`/code-review`** run (2026-11-18, with ticket 28) and its findings fixed in PR 84, except two left on purpose: the double `generateWeek` and the full-row exercise list

## Decisions for Vang

- [x] **Chat shape:** one question and one answer.
- [x] **Free-text questions:** ready-made questions per topic only.
- [x] **Keep the question:** not stored.

## Notes

- Created 2026-11-17 from Vang's request in chat. It replaces ticket 28's edit icon, edit sheet and "Change the whole plan" boxes; 28 keeps the preference API (slices A and B, done), the onboarding and Settings preference steps, and the dislike and "I ate this" actions as plain buttons.

## Comments

- Partly reversed on 2026-11-20 by the Calendar epic (tickets 33 to 46): see the spec's "Calendar epic" for what changed (typed ideas map to confirmed Options; the Session slider is removed in ticket 37).
