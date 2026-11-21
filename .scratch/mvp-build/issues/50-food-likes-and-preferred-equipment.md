# 50: Food likes and preferred equipment

**What to build:** The user marks foods they like and the equipment they have or prefer; liked foods weigh the meal ideas and the equipment narrows the exercise library.

**Blocked by:** 42: Likes

**Status:** done

**Phase:** A (owner-only; nothing here needs a payment method)

**Roadmap week:** after 42 (Calendar epic)

## Why

Ticket 42 shipped exercise likes only. Food likes need the nutrition setup and the meal-idea selection (rules pick ingredient ids, so a liked food is a soft preference there, never a number the AI sets). Preferred equipment has no effect while the engine's equipment is the fixed `DEFAULT_EQUIPMENT`, so it needs the engine to accept a person's equipment first.

## Scope

- Profile columns `liked_foods` and `preferred_equipment` beside `dislikes`, with the same validity checks as `profile_dislikes_valid`; migration needs Vang's sign-off.
- Liked foods rank ahead of otherwise equal ingredients when meal ideas are built; food dislikes still hard-filter.
- A person's equipment replaces `DEFAULT_EQUIPMENT` in the engine input; a safety exclusion still wins and a Session is never left unfillable.
- Settings screens, EN and EL strings, export and delete cover.

## Rules that apply

- Rules own the numbers. Health data stays out of logs, error reports, analytics and AI prompts.
- Every string exists in EN and EL, in wellness wording.

## To do (agent)

- [x] A user can like and unlike foods and sees them in Settings
- [x] A user can set the equipment they have and sees it in Settings
- [x] Liked foods weigh meal ideas; food dislikes still hard-filter
- [x] Equipment narrows the library; a Session is never left unfillable
- [x] Both appear in export and are removed on delete
- [x] **`/code-review`** run and its findings fixed

## Notes

- Built as: migration `0029` adds `profile.liked_foods` and `profile.equipment` (empty means none or not said). Food likes are free text like dislikes (`PUT /nutrition/likes`, same limits via `MAX_LIKED_FOODS`, shown as `setup.likes`, in the export with the setup): `pickTemplate` prefers a template that has a liked food (`matchesDislike`) after every filter and the effort pool, so an allergen, the eating pattern and a dislike always win. The AI meal-idea prompt and the "another idea" rotation are unchanged (a likes line in the prompt would need Vang's sign-off).
- Equipment: `GET/PUT /equipment` on the profile, in the export; `readProgramInputs` plans with it through `equipmentWithFallback`, which falls back to the default kit plus the training style's usual kit when nothing is set or the list is too thin to fill a Session, so it never blocks a Program (like a dislike) and a safety exclusion still wins. When equipment is set it replaces the style's assumed kit.
- Settings: "Foods I like" (Preferences), "My equipment" (Training) and a new "My exercises" group for the exercise screens, so each group keeps three entries or fewer.
- Vang's sign-off needed: migration `0029` and the EN and EL strings under `settings.foodLikes` and `settings.equipment` (and the "My exercises" group heading).
- Split out of ticket 42 on 2026-11-20.
