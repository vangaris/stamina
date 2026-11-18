# Runna UX study

Written 2026-11-18 for ticket 29. It describes how Runna (the running-plan app, runna.com) is built from the person's side and decides what Stamina takes from it. Everything here is in our own words: no Runna copy, imagery or coach content is reproduced, and Stamina adapts patterns, never branding.

**How it was made.** Public material, plus eight screenshots Vang supplied on 2026-11-18 (Runna's own marketing images of the app: the race-time taster, a workout in progress and its exercise sheet, the Plan home in light and dark, the workout picker and training preferences, the calendar and live run, the support article and coach chat, and a workout detail). The free trial was not started (it asks for a payment method, and Phase A allows none). Marketing images show the app at its best, so what they show is taken as the pattern, not as proof of every state. Things marked *(secondary)* come from third-party write-ups of other app versions.

**What is still unseen.** The long onboarding questionnaire (apart from the race-time taster and the training-preferences summary) and the paywall: no screenshot of either was available. They stay *(secondary)*.

## 1. Runna's flow, step by step

### Acquisition (the public site, seen)

1. **Landing page.** One message and one call to action, the free first week, repeated down the page. Store ratings and short testimonials sit next to the first call to action, with a "featured in" strip under them.
2. **A taster before sign-up.** A three-step race-time estimator with phone screenshots: pick a level and a distance, give a recent time, set days per week and plan length with sliders, then see a predicted time. It gives the person something real before asking for anything.
3. **Plan finder.** Fixed plans (5k to marathon and beyond) in tabs (popular, general, other, ultra), each a card, plus one custom plan card.
4. **Why and how.** Four numbered reasons (a plan made for you, device sync, support beyond the run, strength and mobility next to the running), then four plain steps: get the app, set a goal, train, track progress.
5. **Trust.** Coaches, physios and athletes as profile cards that open a short bio; partner logos; a long FAQ (cost, beginners, injuries, strength, weight loss, syncing).
6. **Business.** A monthly and a yearly price, the first week free, cancel any time. The yearly plan is promoted as the better value. The price comes after the person has seen the value, not before.

### In the app (the supplied screenshots, Runna's help page, and secondary sources)

7. **A welcome carousel**, then a long questionnaire (the race-time taster and the training-preferences summary were seen; the rest is *(secondary)*). Reports range from about 26 to more than 30 screens and around 12 minutes *(secondary)*. It asks about the goal, ability, recent race times, weekly availability, preferred long-run day, units, strength level, equipment, and even how hilly the local routes are *(secondary)*. Runna's own help page confirms the inputs that shape a plan: ability, recent finish times, current weekly distance and longest run, and for returning plans how long it has been since the last run and how often the person exercises.
8. **The paywall comes at the end of the questionnaire**, after the person has invested effort and seen a plan taking shape *(secondary)*. Two options (yearly highlighted, monthly), a weekly-equivalent price, ratings and testimonials.
9. **Home is "Your plan"** *(seen)*: a plan card (race, date, a segmented weekly progress bar, weeks and distance done), a row of four labelled round icon buttons, a card with the estimated race time as a range, then the week as cards with a tick when done. A coach's short note can sit above the week. The tab bar has five outline-icon tabs. A workout in progress shows a timer, a segmented progress bar by part and exercise cards with flat illustrations; an exercise opens a sheet with chips for equipment and body area, a tip, a notes field and a video. Workouts are colour-coded by type in the calendar and the picker.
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

What the screenshots show, screen by screen, with the matching Stamina screen. Wording below is ours.

| Screen (seen) | The one thing it asks or shows | Controls | Primary action and progress | Stamina's matching screen |
| --- | --- | --- | --- | --- |
| Race-time taster, step one | Your level and the distance you train for | Two groups of rounded option pills (four levels, four distances), each question headed by a small outline icon in a rounded square | One wide button at the bottom, greyed out until both are answered | Sport step (option cards); Stamina's Continue is also disabled-by-validation, but shows the missing answer instead of greying out |
| Race-time taster, step two | A recent time, days a week, and how long to train | Three boxed number fields for hours, minutes and seconds; a slider with numbered ticks from one to seven; three option pills for the plan length | The same wide button, now active | Week step (Stepper for Sessions per week, day chips, length chips) |
| Race-time taster, result | A predicted finish time, shown as a narrow range, with the words "based on your level and availability" | A photo header, the range in very large type, a quiet note that a full plan gives a more accurate prediction | One white button: build my plan | None: Stamina shows no prediction; the nearest is the reveal ("your first week is ready") |
| Training preferences summary | What Runna set from the answers, in two tiles (training volume, difficulty) | Tiles with an "edit preferences" link, a Continue button | Continue | Reveal; it does not say what was chosen from your answers or let you edit them there |
| Plan home (light and dark) | Your plan: race, date, weeks done and distance done | A card with a segmented weekly progress bar; four round icon buttons with labels under them (current week, rearrange workouts, connected apps, manage plan); a card for the estimated race time (range, an info icon, a "see more" expander); the week as cards with a tick when done | Open a week or a workout; the bottom tab bar | Session tab (one slider that opens on the next Session) and Today |
| Calendar | The weeks as rows of colour-coded workout cards, a tick on done ones, an "add" cell on free days, weekly totals | List with sticky weekly headers; save at the top right | Save | Week view (a plain list by date; no rearranging, by design: the rules own the schedule) |
| Workout picker | What to start: a target (distance, time, calories) or a workout type (easy, long, intervals, tempo, hills, race, strength, pilates, mobility) | Two tabs (new, saved); a grid of colourful tiles, each with an icon and a faint large icon behind | Tap a tile | None (Stamina schedules Sessions itself) |
| Workout in progress (strength) | The current part of the workout and its exercises | A large timer; a segmented progress bar by part with a "Part 2" label; exercise cards with a flat illustration, equipment and muscle icons and the reps, joined by small connectors | A pinned bottom bar with Pause or Stop and a second button | Focus mode in the Session screen (one exercise, set dots, Stop) |
| Exercise sheet | One exercise in detail | A sheet with back and close; an illustration; equipment and body-area chips with icons; the reps; a tip with a light-bulb icon; a notes field; a coach video card; a description | Close or back | Exercise image and instructions in the Session screen |
| Live run (intervals) | The current lap target and what is next | A huge target figure, "up next", a segmented progress bar, a six-figure stat grid, a map, an encouraging voice-coach line with a waveform | Pause and next lap | None (Stamina has no live tracking) |
| Workout detail | One finished workout | A map header, a coloured type tag, rows with an icon each (date, place, plan week, source), a stat grid, a Share button | Share | Session detail after finishing |
| Coach chat | A message thread with a named coach, with "active a few minutes ago" | Chat bubbles with avatars, a message field with a plus button | Send | The Advice sheet: one ready-made question, one answer, no thread, no human coach |
| Support article | A help article with a video | Long-form text with a medical-information disclaimer near the top | Read | "How your Program is built" in Settings |

## 4. Icons and controls

**Icon style.** One consistent family: outline icons with a uniform stroke and rounded ends, used in four ways. As a small mark in a rounded square beside each question heading; as the five tab-bar icons, each with a text label under it; as round buttons with a label below for the four quick actions; and as the leading icon of each meta row in a detail screen. Filled colour appears only on the type tiles and tags. There are no icon-only buttons without a label except the close, back and bell controls.

**Tab bar.** Five tabs, outline icon above a text label, the active one in the filled or darker state: Today, Plan, Activities (later Calendar and Progress in the dark version), Community, Support. The tab set differs between the two screenshots, so the tab names are not fixed. Stamina has four tabs (Today, Session, Meals, Progress) with text only, no icons.

**Controls seen.**

| Control | Where | Stamina's kit |
| --- | --- | --- |
| Option pills, single choice | Level, distance, plan length | `ChipGroup` and `Chip` (also as cards) |
| Slider with numbered ticks | Days a week, one to seven | None: `Stepper` is used for small counts, which is easier to operate precisely and by keyboard |
| Boxed hours, minutes and seconds fields | A recent time | `TextField` (no time-entry control; Stamina asks no times) |
| Segmented progress bar | Weeks completed, parts of a workout | `ProgressBar` (continuous) and `SetDots` |
| Round icon button with a label | Quick actions on the plan home | None |
| Colour-coded tile or card per workout type | Picker, calendar, plan | None: Stamina shows the Session focus as text only |
| Expandable summary card with an info icon | Estimated race time | `Card`; no expander |
| Sheet with back and close | Exercise details, chat | `Sheet`, `AdviceSheet` |
| Tabs | New and saved in the picker | `Tabs` |
| Pinned bottom action bar | Pause or Stop and next | Stop is a button in the Session screen; no pinned bar |
| Greyed disabled primary button until the form is complete | The taster | `Button` has a disabled state; the onboarding validates on Continue instead |

**What Stamina lacks.** An icon family (only a few inline outline SVGs: the Advice bubble, the carousel arrows, the close cross, all already outline with round ends), icons in the tab bar, a colour per Session focus, and a labelled round-button row.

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
| Outline icons above the tab labels | **Adopt** | Stamina's few inline icons are already outline with round ends, so the style fits; icons speed up scanning, the text label stays for everyone. Ticket 32 |
| A plain explanation of how the plan is built and adapted | **Adopt** (done) | Ticket 31, merged |
| Race-time taster before sign-up (level, distance, a time, days a week, length; result as a range; one button to build a plan) | **Adapt** (decision) | The pattern works because it is short, gives something real and ends in one action. Stamina has no race times and no Profile before sign-up, so a taster would have to be a sample-week shape from sport and days a week, shown with no health data and nothing stored. Vang decides |
| A summary of what was set from your answers, with an edit link, before the plan | **Adapt** (later) | The reveal could say in two or three tiles what the answers decided (the sport, the days, the Goal) and link to where each is changed; it pairs with ticket 31. Not ticketed until Vang wants it |
| Result as a range, not a single figure | **Adapt** (idea) | Honest about uncertainty; Stamina shows no predictions today, so it applies only if one is added |
| Colour-coded workout types | **Adapt** (later) | A Session-focus tag helps scanning, but colour must never be the only signal (a text label stays) and the colours need tokens for light and dark. Waits on ticket 32's icon decision |
| Segmented progress bar for the weeks or the parts of a workout | **Adapt** (later) | Stamina's `SetDots` and `ProgressBar` cover it; a segmented week bar on the Session tab is a small addition once wanted |
| Slider with numbered ticks for days a week | **Skip** | The `Stepper` is more precise and keyboard-friendly for a count of one to seven |
| Disabled primary button until the form is complete | **Skip** | Greying out hides what is missing; Stamina names the missing answer on Continue |
| Round icon quick actions (current week, rearrange, connected apps, manage plan) | **Skip** | Stamina has fewer actions and the rules own the schedule, so there is no "rearrange" |
| Calendar with drag to rearrange | **Skip** | The rules own the schedule; changes are suggestions to accept or decline |
| Live run tracking, maps, voice coach | **Skip** | Outside the MVP |
| Human coach chat, coach video, support articles tab | **Skip** | Stamina has no coaches; the Advice sheet and the Settings explainer are the answer. Phase B if ever |
| Long questionnaire, 26 to 30+ screens | **Skip** | Stamina's six screens ask one idea each; length is a cost |
| Paywall, price cards, free week | **Skip** | Phase A has no payment; Phase B |
| Ratings, testimonials, press strip, coach cards | **Skip** | Nothing to show in a closed beta |
| Notifications asked inside setup | **Skip** | Stamina asks after the first Check-in |
| Device and Strava sync | **Skip** | Outside the MVP |
| Accept or decline suggestions | **Already have** | Adaptations work this way |
| Flat illustrated exercise figures | **Skip** | Stamina uses the licensed wger images with their credits; a custom illustration set is a content project, not a UX change |

## What is still open

- Runna's long onboarding questionnaire and its paywall: no screenshot was available (do not start the trial).
- Decisions for Vang (in ticket 29): whether to add a taster on the invite page, and whether to confirm the icon style (recommended: outline, 24 px, stroke 2, round caps, as the existing inline icons).

## Sources read

Runna's public site (runna.com); Runna's help-centre article on how plans are built around current fitness; third-party write-ups of the Runna app (App Showcase on screensdesign.com, and a UX case study that could not be opened, so only its search summary was used); eight marketing screenshots of the app supplied by Vang on 2026-11-18. All wording above is ours; no Runna image or text is reproduced.
