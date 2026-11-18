# Runna UX study

Written 2026-11-18 for ticket 29. It describes how Runna (the running-plan app, runna.com) is built from the person's side and decides what Stamina takes from it. Everything here is in our own words: no Runna copy, imagery or coach content is reproduced, and Stamina adapts patterns, never branding.

**How it was made.** Only public material: the public site, Runna's help-centre article on how plans are built, and third-party write-ups of the app. The free trial was not started (it asks for a payment method, and Phase A allows none). Where a screen could not be seen from outside, it says so. Third-party descriptions are marked *(secondary)*: they cover different app versions and regions and are not checked against the app.

**Gap that remains.** The in-app screens (the quiz questions as drawn, the plan and workout screens, the tab bar, icons, sliders and steppers) were not available from public sources. That part of the study needs the screenshots Vang offered to send; see "What is still open".

## 1. Runna's flow, step by step

### Acquisition (the public site, seen)

1. **Landing page.** One message and one call to action, the free first week, repeated down the page. Store ratings and short testimonials sit next to the first call to action, with a "featured in" strip under them.
2. **A taster before sign-up.** A three-step race-time estimator with phone screenshots: pick a level and a distance, give a recent time, set days per week and plan length with sliders, then see a predicted time. It gives the person something real before asking for anything.
3. **Plan finder.** Fixed plans (5k to marathon and beyond) in tabs (popular, general, other, ultra), each a card, plus one custom plan card.
4. **Why and how.** Four numbered reasons (a plan made for you, device sync, support beyond the run, strength and mobility next to the running), then four plain steps: get the app, set a goal, train, track progress.
5. **Trust.** Coaches, physios and athletes as profile cards that open a short bio; partner logos; a long FAQ (cost, beginners, injuries, strength, weight loss, syncing).
6. **Business.** A monthly and a yearly price, the first week free, cancel any time. The yearly plan is promoted as the better value. The price comes after the person has seen the value, not before.

### In the app (secondary sources, and Runna's help page)

7. **A welcome carousel**, then a long questionnaire. Reports range from about 26 to more than 30 screens and around 12 minutes *(secondary)*. It asks about the goal, ability, recent race times, weekly availability, preferred long-run day, units, strength level, equipment, and even how hilly the local routes are *(secondary)*. Runna's own help page confirms the inputs that shape a plan: ability, recent finish times, current weekly distance and longest run, and for returning plans how long it has been since the last run and how often the person exercises.
8. **The paywall comes at the end of the questionnaire**, after the person has invested effort and seen a plan taking shape *(secondary)*. Two options (yearly highlighted, monthly), a weekly-equivalent price, ratings and testimonials.
9. **Home is the week's plan**, each workout a colour-coded card *(secondary)*. A workout shows warm-up, main set and cool-down, with a choice of outdoors or treadmill *(secondary)*.
10. **Adaptation is offered, not forced.** The app may suggest new pace targets from completed workouts and the person accepts or declines (Runna's help page). Weekly distance rises gradually with a cap. Plans for coming back from injury or birth, or from a break, progress more slowly. The help page names a *Training Preferences* screen for weekly distance and longest run.
11. **Insights after a workout** are said to appear once a workout is logged *(secondary)*; where they live is not stated.

## 2. Flow map: Runna next to Stamina

| Stage | Runna | Stamina today | Gap |
| --- | --- | --- | --- |
| Reach | Public site, free first week, estimator taster | Invite page only (invite-only beta) | No taster before sign-up |
| Account | Account first, then app | Invite code, then email sign-in | Same shape |
| Setup | 26 to 30+ screens, about 12 minutes *(secondary)* | Six screens: About, Sport, How you play, Goal, Week, Exercises to skip (skippable), one idea each | Ours is much shorter on purpose |
| Safety | Injury questions folded into the quiz *(secondary)* | Consent, then Screening with outcomes and stop flags | Ours is stricter and separate |
| Plan reveal | Plan shown, then the paywall *(secondary)* | The reveal ("your first week is ready"), no payment | No paywall in Phase A |
| Daily use | Week of colour-coded workout cards | One Session slider that opens on the next Session, one Meals slider that opens on the next meal, Today timeline, Advice sheet on each item | Cards are not colour-coded by type |
| Adapting | Accept or decline suggested changes | Adaptation suggestions to accept or decline | Same shape |
| Coming back | Dedicated conservative plans | Check-in and stop flags; no "coming back after a break" path | Gap (rules and safety, not copy) |
| Explaining | Help article on how plans are built | Nothing in the app explains how the plan is built | Gap: cheap and useful |
| Business | Monthly or yearly, first week free | Free beta, no payment | Phase B |

## 3. Screen by screen: the one question, the control, the action

Only the public site could be read in full. For the app, what the sources agree on is below; the rest stays a gap until screenshots arrive.

| Screen | The one thing it asks or shows | Control | Stamina's matching screen |
| --- | --- | --- | --- |
| Estimator step 1 | Level and distance | Option cards | Sport step (option cards) |
| Estimator step 2 | A recent time | Typed field | none (we ask no race times) |
| Estimator step 3 | Days a week and plan length | Sliders | Week step (stepper for Sessions per week, day chips) |
| Questionnaire | One answer per screen *(secondary)* | Not confirmed | Onboarding, one idea per screen |
| Paywall | Choose monthly or yearly | Two plan cards, yearly highlighted | none (Phase A) |
| Home | The week's workouts | Colour-coded cards | Session slider |
| Workout | Warm-up, main work, cool-down | List, outdoors or treadmill choice | Session overview and Focus mode |
| Suggested change | Accept or decline a new target | Two buttons | Adaptation card |

## 4. Icons and controls

Not available from public sources. Stamina's side, for the comparison once Runna's is known: the kit in `packages/ui` has Button, Card, Carousel, Checkbox, Chip, ChipGroup, LoadBars, ProgressBar, RestTimer, Select, SetDots, Sheet, Skeleton, Stepper, Tabs, TextField, Textarea, Toast, AdviceSheet and BottomNav. There is no icon set: icons are a few inline SVGs (the Advice bubble, the carousel arrows, the close cross). A consistent icon set is a decision for Vang, listed below.

## 4b. Business flow compared

| Topic | Runna | What fits Stamina |
| --- | --- | --- |
| Value before sign-up | Estimator taster | Phase A fits a taster only if it needs no Profile and no health data; a decision for Vang |
| Trial | First week free, card needed | Not in Phase A (no payment method); Phase B |
| Price display | Two plans, yearly highlighted, weekly equivalent | Phase B |
| Social proof | Ratings, testimonials, press | Phase B; an invite-only beta has none to show |
| Coach credibility | Named coaches with credentials | Stamina has no coaches; its credibility is the licensed professional's sign-off of the safety rules, which belongs in the launch gate, not on a page yet |
| Setup length | Long, with the paywall at the end | Keep it short; no paywall |

## 5. Adopt, adapt, skip

| Finding | Decision | Why |
| --- | --- | --- |
| A plain explanation of how the plan is built and adapted (inputs, caps, accept or decline) | **Adopt** | Cheap, builds trust, matches the rules-own-the-numbers design; wellness wording only. Ticket 31 |
| Race-time estimator taster before sign-up | **Adapt** (decision) | Needs something Stamina can show without a Profile or health data; Vang decides |
| Colour-coded workout cards | **Adapt** (later) | A Session-focus tag on the Session slide could help scanning, but needs the icon and colour decision first |
| Dedicated conservative "coming back" plans | **Adapt** (later) | A rules and safety change (stop flags, Check-in), not UI; its own ticket if Vang wants it, with sign-off |
| Long questionnaire, 26 to 30+ screens | **Skip** | Stamina's six screens ask one idea each; length is a cost |
| Paywall at the end of setup, price cards | **Skip** | Phase A has no payment; Phase B |
| Free week, trial | **Skip** | Needs a payment method |
| Ratings, testimonials, press strip | **Skip** | Nothing to show in a closed beta; Phase B |
| Coach profile cards | **Skip** | Stamina has no coaches |
| Asking for notifications inside setup | **Skip** | Stamina asks after the first Check-in, which is gentler |
| Device and Strava sync | **Skip** | Outside the MVP |
| Accept or decline suggestions | **Already have** | Adaptations work this way |
| Welcome carousel | **Skip** | The Reveal already shows value; a carousel before it adds a step |

## What is still open

- Runna's in-app questionnaire, plan, workout and paywall screens, tab bar, icons, sliders and steppers need Vang's screenshots (do not start the trial).
- Decisions for Vang are in ticket 29: screenshots, a taster on the invite page, an icon set.

## Sources read

Runna's public site (runna.com); Runna's help-centre article on how plans are built around current fitness; third-party write-ups of the Runna app (App Showcase on screensdesign.com and a UX case study that could not be opened, so only its search summary was used). All wording above is ours.
