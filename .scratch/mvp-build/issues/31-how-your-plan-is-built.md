# 31: "How your plan is built": a plain explainer in Settings

**What to build:** One short screen in Settings that says in plain words how Stamina builds and adapts the plan: what it asks (sport, days, Goal, the training week, the Screening answers), who owns the numbers (rules, not the AI), what the AI may and may not do, how it adapts (suggestions you accept or decline, never forced), and what to do when something hurts or feels wrong (Check-in, Stop). Nothing here changes a number or a rule.

**Blocked by:** none

**Status:** ready-for-agent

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

## To do (agent)

- [ ] **Design note:** the sections and the sentence each makes true, checked against the rules in `docs/mvp-plan.md` and `docs/ai.md`
- [ ] **Screen and Settings entry** (`features/settings`), with a container, one composable if it needs state, and the strings in `packages/i18n`
- [ ] **Tests:** the Settings list test, a component test for the sections, a Playwright journey Settings → How your plan is built in EN and in Greek, axe in both themes
- [ ] **`/code-review`** run and its findings fixed

## Decisions for Vang

- [ ] **Wording:** read and approve the EN and EL copy before merge (the sign-off note).

## Notes

- Created 2026-11-18 from the adopt list of ticket 29.
