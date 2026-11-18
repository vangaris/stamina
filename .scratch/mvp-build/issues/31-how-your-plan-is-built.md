# 31: "How your Program is built": a plain explainer in Settings

**Wording:** the glossary says Program, not plan, so the screen is "How your Program is built".

**What to build:** One short screen in Settings that says in plain words how Stamina builds and adapts the plan: what it asks (sport, days, Goal, the training week, the Screening answers), who owns the numbers (rules, not the AI), what the AI may and may not do, how it adapts (suggestions you accept or decline, never forced), and what to do when something hurts or feels wrong (Check-in, Stop). Nothing here changes a number or a rule.

**Blocked by:** none

**Status:** done

**Phase:** A (owner-only; nothing here needs a payment method)

**Roadmap week:** after 29

## Why

Ticket 29 (the Runna UX study, `docs/design/runna-ux-study.md`) found that Runna explains how a plan is made and adapted in a help article, and that Stamina has nothing in the app that does. It costs little, builds trust and states the design: rules own the numbers, the AI only picks from pre-filtered lists, and every change is a suggestion.

## Scope

- A Settings entry "How your plan is built" and one screen of short sections (headings and a few sentences each), EN and EL.
- Wellness wording only (see the never-advise list in the safety rules): no diagnosis, no treatment, no supplement or dose advice; pain or injury points to the Check-in and Stop and to a professional.
- Describes only what exists: the training week, Blocks and Deload in plain words without numbers that could go out of date, Adaptations as suggestions, the Advice sheet as explanations in words, Meals targets from the Unlock Meals answers.
- No new rules, no AI call, no migration.

## Rules that apply

- **Copy needs Vang's sign-off note in the PR** (safety-critical: copy). Greek follows `docs/greek-style-guide.md`.
- **Every string exists in EN and EL**; no truncation in Greek at 375 x 667; axe passes in light and dark.
- Describe, never promise: no outcomes, no "will", no medical claims.

## Design (2026-11-18)

Seven short sections, each one claim checked against `docs/mvp-plan.md` section 3 and 4, `docs/ai.md` and the glossary. No number that is only a starting value to tune from beta data is stated, so the copy cannot go stale.

| Section | The claim | Where it is true |
| --- | --- | --- |
| What it starts from | Your sport and days, your Goal, your training week and what you chose to skip; the sport's description is approved before anyone sees it | Onboarding answers, Exercises I avoid, Sport Profile approval |
| Who decides what | Rules set every number and when each Session happens; the AI only picks which exercise fills a slot, from a list the rules narrowed; it never sets a number or changes the Program | `docs/ai.md`, spec "Who decides what" |
| How it is organised | Blocks with one focus, building up and ending in an easier Deload week | Spec Blocks |
| How it adapts | Suggestions from play, Sessions and Check-ins; accept or decline each; a good day never makes it harder; missed Sessions are never piled up | Spec Suggestions and Missed Sessions |
| Meals | Unlock Meals answers set the targets; meal ideas use foods that fit; the amounts are worked out by rules | Nutrition targets, meal ideas |
| Asking for advice | The advice button explains in words and never changes the Program | `POST /advice` |
| Safety first | A wellness tool, not medical advice, does not replace a doctor; Screening shapes what is left out; if something hurts, Stop or the Check-in, and talk to a doctor | Screening, stop flags, disclaimer |

The words "diagnose" and "treat" are not used (the never-advise terms), even in the negative: "not medical advice" and "does not replace a doctor" say it. Modules: `features/settings` gets a `HowItWorksContainer` (presentational sections from a config list, no state, so no composable), a `HowSection` enum for the section ids, strings `settings.how.*`, a route `/settings/how` and a new "About" group so no group goes over three entries.

## To do (agent)

- [x] **Design note:** the sections and the sentence each makes true, checked against the rules in `docs/mvp-plan.md` and `docs/ai.md`
- [x] **Screen and Settings entry** (`features/settings`), with a container, one composable if it needs state, and the strings in `packages/i18n`
- [x] **Tests:** the Settings list test, a component test for the sections, a Playwright journey Settings → How your plan is built in EN and in Greek, axe in both themes
- [x] **`/code-review`** run (2026-11-18) and its findings fixed: the Meals and "Who decides what" copy now says the AI suggests foods and portions inside the rules' limits, the Greek intro is rewritten, the page is no longer behind the safety guard, the section order is explicit, and a unit test checks EN and EL copy for every section

## Decisions for Vang

- [x] **Wording:** approved by Vang in chat (2026-11-18); the copy changed after the code review (meals and who decides what) and needs the same approval on that PR

## Notes

- Created 2026-11-18 from the adopt list of ticket 29.
