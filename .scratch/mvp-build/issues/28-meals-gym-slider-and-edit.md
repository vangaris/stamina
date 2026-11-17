# 28: Meals and Gym program as sliders, with onboarding preferences and an edit icon per item

**What to build:** Meals and the Gym program are read as sliders (one meal or one exercise per slide), and each slide, and each whole plan, has an edit icon where the person tells the app what is true: "I ate this", "I don't like this", "I'm tired", "change my weekend meals, I prefer these foods". The same preferences are asked once in onboarding. The plan then adapts through the rules; the person never types a number.

**Blocked by:** none (builds on the Carousel from 26 and the `adaptations` and `feedback` features; check them before designing)

**Status:** ready-for-agent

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
- Choices, each a single tap with an optional short note: *I ate this* (logs it, with the item if it was one food, e.g. the chicken), *I don't like this* (this item or this kind of item, from now on), *I'm tired* (today's Session or the day's meals, wellness wording), *Swap it* (one item), *Change the whole plan* (e.g. "this weekend's meals, I like these foods more": pick liked foods from the ingredient list).
- Every choice is stored as a preference or a log against an ingredient ID or exercise ID, not as free text the AI reads.

**Onboarding**
- One short step each for food (foods I like, foods I don't eat or dislike) and gym (exercises I dislike or can't do), skippable, editable later from the same edit icon and from Settings.

## Rules that apply (read before designing)

- **Rules own the numbers.** An edit changes which items are chosen, never the calories, sets, loads or the Block. A dislike filters the pre-filtered ingredient and exercise pools; the AI still only picks IDs from what is left. A "tired" report goes through the existing adaptation rules, not a new rule invented here.
- **Health data stays out of AI prompts.** Free-text notes are stored for the person but are not sent to the model; only IDs of liked and disliked items are. Needs checking against `docs/ai.md` before the Design step.
- **Wellness wording only**, EN and EL for every string (see the never-advise list in the safety rules).
- **Vang's sign-off note in the PR:** copy, any change to AI prompts or validators (`MEAL_IDEAS_PROMPT_VERSION` and the evaluation set run when they change), and migrations for the preference tables.
- **Free tier only.** Regenerating a weekend of meals costs Workers AI Neurons (about 470 per meal-day call, 10,000 a day); the per-user cap and the fallback to templates stay.

## To do (agent)

- [ ] **Design note:** modules, interface and seams (API over HTTP for the preference and edit endpoints, `app-core` mediator for the container-composable flow); decide where preferences live (profile or a new `food_preference` / `exercise_preference` table) and what `feedback` and `adaptations` already cover
- [ ] **Preferences API:** save, read and delete liked and disliked ingredients and exercises, and "I ate this" per item; domain rules filter the pools; test through the API seam
- [ ] **Plan-level change:** "change my weekend meals / my whole gym program" regenerates from the preferences (rules and templates when the AI is unavailable or over its cap); never changes numbers
- [ ] **Meals slider** (meals, then items) with skeleton, error and Retry; opens on the next meal; position kept after an edit
- [ ] **Gym slider** (Sessions, then exercises) with the same states
- [ ] **Edit icon and sheet** as a UI-kit component in `packages/ui` (own package, dev-page demo, tests, 44 px target), used for item, meal or Session, and whole plan
- [ ] **Onboarding steps** for food and gym preferences (skippable) and the same lists editable in Settings
- [ ] **EN and EL strings**, no truncation in Greek at 375 x 667; axe passes in light and dark
- [ ] **Playwright journey:** dislike an exercise, see it replaced; say "I ate the chicken", see the meal item marked; change the weekend meals
- [ ] **`/code-review`** run and its findings fixed

## Decisions for Vang

- [ ] **Free text:** may a person type a note ("I ate the chicken, I prefer fish")? Proposed: yes for their own record, but only chosen IDs reach rules and the model. Or structured choices only for the MVP?
- [ ] **How far does "tired" go?** Proposed: lighter Session for today through the existing adaptation rules. A repeated "tired" or any pain wording goes to the Check-in and stop-flag path, not to this screen.
- [ ] **Is the whole-plan change in the MVP or Phase B?** It is the costliest part (AI regeneration); per-item edits and onboarding preferences work without it.

## Notes

- Created 2026-11-17 from Vang's request in chat. The first version of this file only said "meals as a slider"; the follow-up message widened it to Gym, onboarding and edit.
- Numbering: after 27; the order of the work (sliders, preferences API, edit sheet, onboarding) is for the Design step to settle.
