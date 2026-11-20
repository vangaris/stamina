# 50: Food likes and preferred equipment

**What to build:** The user marks foods they like and the equipment they have or prefer; liked foods weigh the meal ideas and the equipment narrows the exercise library.

**Blocked by:** 42: Likes

**Status:** ready-for-agent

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

- [ ] A user can like and unlike foods and sees them in Settings
- [ ] A user can set the equipment they have and sees it in Settings
- [ ] Liked foods weigh meal ideas; food dislikes still hard-filter
- [ ] Equipment narrows the library; a Session is never left unfillable
- [ ] Both appear in export and are removed on delete
- [ ] **`/code-review`** run and its findings fixed

## Notes

- Split out of ticket 42 on 2026-11-20.
