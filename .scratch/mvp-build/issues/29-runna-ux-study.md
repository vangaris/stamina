# 29: UX study of Runna: flow, icons, sliders and business flow, and what Stamina adopts

**What to build:** A written study of how Runna (the running-plan app, runna.com) is built from the person's side, step by step, and a decided list of what Stamina takes from it. The output is a document and follow-up tickets, not UI code. Stamina adapts patterns; it does not copy Runna's branding, copy, imagery or coach content.

**Blocked by:** none

**Status:** done

**Phase:** A (owner-only; nothing here needs a payment method). Do **not** start Runna's free trial: it asks for a payment method. Use only public pages, store listings and help pages, plus screenshots Vang supplies.

**Roadmap week:** after 28

## Why

Vang's request (2026-11-17): follow step by step how the UX of Runna is built (flow, icons, sliders, business flow) and use it to shape Stamina's UX. Stamina is the same shape of product (a plan the app builds around the sport a person does), so Runna's flow is the nearest reference.

## What the public site shows (read 2026-11-17, in my own words)

- **Acquisition flow:** landing page, then a single "start your free trial" call to action repeated down the page; one non-trial entry, an estimated-race-time calculator (three short questions: current level and distance, how long a plan and how many days a week, then an instant estimate). It gives value before sign-up.
- **Business flow:** first week free, cancel any time; one paid plan with a monthly and a yearly price (about 20 and 120 euro); account first, then download the app, then the plan appears there. Social proof sits next to the call to action (store ratings, two short quotes, "as featured in").
- **Plan choice:** a tabbed list (popular, general, other, ultra) of fixed plans (5k, 10k, half, marathon) plus one custom plan (6 to 26 weeks, 5 to 50 km), each card with "learn more".
- **Product story:** four numbered reasons (personalised plan, device sync, holistic support such as form, nutrition and injury tips, strength and mobility next to the running), then a four-step "how it works" (account, set the goal, train with synced devices, track progress and stay motivated).
- **Trust:** a named coach team with credentials, shown as cards.
- **Not visible from outside:** the in-app onboarding quiz, the plan and workout screens, the paywall timing, the icons and slider patterns. These are in the to-do.

## To do (agent)

- [x] **Collect the in-app flow without a trial:** from store listing screenshots, Runna's public help pages and screenshots Vang sends; list each screen in order (sign-up, quiz questions, plan preview, paywall, home, workout, progress) with what one screen asks or shows
- [x] **Flow map:** one diagram of Runna's flow (acquisition, onboarding, plan, daily use, paywall) next to Stamina's current flow (invite, sign-in, onboarding, reveal, Today); mark the gaps
- [x] **Screen-by-screen notes:** for each screen the single question it asks, the control used (cards, slider, stepper, tiles), the primary action, and how progress is shown; compare with the matching Stamina screen
- [x] **Icon and control inventory:** the icon set style (outline, filled, size), the tab bar icons and labels, the slider and stepper patterns, the cards; map each to what exists in `packages/ui` and name what is missing (an icon set is a decision, see below)
- [x] **Business-flow comparison:** value-before-sign-up, trial, pricing display, social proof, coach credibility; for each, what fits Stamina's invite-only beta and Phase A (no payment method) and what is Phase B
- [x] **Adopt / adapt / skip table:** for every finding one of adopt, adapt, skip, with a one-line reason, and a follow-up ticket for each "adopt" (numbered after 29)
- [x] **Write it up** in `docs/design/runna-ux-study.md` and link it from the ticket; no Runna images or text copied (describe, do not reproduce); EN and EL copy rules and the wellness-wording rule apply to anything adopted

**Progress (2026-11-18):** the study is written in `docs/design/runna-ux-study.md`, with the in-app screens added from the eight screenshots Vang sent (the long questionnaire and the paywall were not among them and stay secondary). Two "adopt" follow-ups exist: ticket 31 (done) and ticket 32 (outline icons above the tab labels). What is left is Vang's two decisions below.

## Decisions for Vang

- [x] **Screenshots:** received 2026-11-18 (eight; the long questionnaire and the paywall were not among them). Asked: can you send screenshots of Runna's onboarding quiz and plan screens (from your own phone or the store pages)? Without them the in-app part of the study stays a gap
- [x] **Value before sign-up:** do we want a small public calculator or taster on the invite page (Runna's race-time estimate is the model)? It needs a decision on what Stamina can show without a Profile and without health data. Recommended: not now; if wanted later, a sample week from sport and days a week with nothing stored (study section 5). Decided 2026-11-19: not now.
- [x] **Icon set:** is a consistent icon set in scope (today the kit uses text and a few inline marks)? If yes, which style. Recommended: outline, 24 px, stroke 2, round caps (ticket 32). Decided 2026-11-18: outline; built and merged in ticket 32.

## Notes

- Created 2026-11-17 from Vang's request in chat; the link Vang gave carried ad-campaign tracking parameters, which are not needed, so the plain site was read and cookies were declined.
- Rules that stay: wellness wording (no medical claims), health data out of analytics, one idea per screen only where Vang decided it (ticket 27: the sport step), nothing here may need a payment method in Phase A.
