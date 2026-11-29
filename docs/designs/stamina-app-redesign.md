# Stamina app redesign (Claude Design, "Stamina App")

- **Status:** planned; no app code yet
- **Date:** 2026-11-29
- **Source:** the Claude Design prototype saved in [`docs/design/stamina-app/`](../design/stamina-app/). It is a **visual reference**: its numbers, plans and rules are example values written into the prototype. The app is built from its own components, tokens and rules.
- **Tickets:** 54 to 67 in `.scratch/mvp-build/issues/`

The stylesheet was retyped when the files were saved and has not been compared byte for byte with the original. Where an exact colour or size matters, check it in Claude Design.

## Decided by Vang (2026-11-29)

| Question | Decision |
|---|---|
| How to start | Plan the whole design before writing app code |
| Navigation | Today, Calendar, Meals, Add. Progress is reached from Today's weekly load. **This reverses ticket 48** |
| Red contrast | Light text on `#ec3013` measures 3.76:1. Buttons and small text use `#ae1800` (6.41:1 on the page colour); the bright red stays for large headlines and decoration |
| Dark mode | Light only. The dark theme is removed |
| Greek type | Archivo for Latin, the device's font for Greek |
| Check-in | Keeps the three scores |
| Session types | Words in a neutral tag; the per-type colours go |
| Kept although the prototype leaves them out | Invite and sign-in, consent, Screening, Greek, numbers from the domain rules |

## The look

| Part | Design |
|---|---|
| Colours | Page `#f3f2f2`, surface `#eae9e9`, text `#201e1d`, accent `#ec3013`, a neutral ramp and an accent ramp (see the stylesheet) |
| Shape | No rounded corners. 2px rules between sections, 1px hairlines inside them. Choices drawn as grids of square cells; the chosen cell is dark with light text |
| Type | Archivo 400, 600 and 800. Large screen titles; small uppercase kickers |
| Controls | Primary buttons are full width with the label left and an arrow right. At least 44px tap targets |
| Bottom bar | Icon over label, a 3px bar on the current tab, Add as a filled cell |

Accessibility limits the tickets must hold:

- The bright red passes only as large text (at least 24px, or 18.66px bold) and as decoration.
- The design's grey `#7d7979` on tab labels measures 3.85:1. Use `#605d5d` (5.83:1) for small text.
- The 40% divider is for decoration. A control's edge needs 3:1.
- The design uses red for the accent. Danger and stop messages must not rely on colour: they keep an icon, words and a heavier edge.
- Dots and marks differ by shape or fill as well as colour, and carry a text label.

## Navigation

| Tab | Holds |
|---|---|
| Today | A new dashboard, a real route again (`/today`) |
| Calendar | Day, Week, Month. The Day view of today no longer embeds Today |
| Meals | As now, restyled |
| Add | Not a page: opens a sheet with **I played** and **Add event** |

Progress keeps its route and is opened from Today's weekly load. The prototype has **no way into Settings**; Today's header gets one. Everything that now leads to the Calendar because of ticket 48 (onboarding, the reveal, safety screens, stop flags, the install guide, the reminder push and email links) is decided again in ticket 57.

## Where the prototype and the app differ

The "Plan" column is what the tickets assume. Rows marked **ask** were not put to Vang; the ticket that needs the answer says so.

| # | Prototype | App today | Plan |
|---|---|---|---|
| 1 | Archivo everywhere, English only | English and Greek | **Decided:** Archivo for Latin, the device's own font for Greek, checked on screen. (Archivo's official metadata lists latin, latin-ext and vietnamese: no Greek) |
| 2 | Font loaded from Google Fonts | System font | Self-host. No request to Google from a person's device |
| 3 | One-tap Check-in: Ready, A bit flat, Run down | Sleep, muscles, energy, each 1 to 5 | **Decided:** keep three scores: the rules and the Glossary depend on them. Restyle only. "Anything unusual?" stays |
| 4 | Fuel and Meals show kcal eaten; "Something else" counts as eaten | Meal Logs record Ate it, Something else, Skipped | **ask again before tickets 58 and 63.** Vang answered "follow design with mt extra funcyionsality" on 2026-11-29; what it asks for is not yet confirmed. Until then no kcal eaten is shown or invented |
| 5 | Events and Activities have a start time; a pre-play meal is timed from it | An Event has a kind, day, length and sport | **ask.** No start time in this redesign. Adding it needs a migration and its own ticket |
| 6 | "I played" is missing | The main way to Log an Activity and its Load | Keep it, under Add |
| 7 | Change: pick Scope, then an Option such as Swap for mobility, Move, Keep both; "This week" also eases the next hard Session | The rules make the Options (Recovery Session, drop a set, move) and each has its Scope; the person can type an idea or keep the plan | Restyle as two steps. **Options, their Scope and their text stay the rules'.** No new change rule |
| 8 | A Session is a checklist: tap each exercise, then Finish | Sets with weight, reps and RPE, offline, with swaps | Keep set logging: progression and Load need it. The checklist look applies to the overview |
| 9 | Onboarding: four steps | Needs, age and country, sport, play, goal, week, style, exercises to skip | Keep every step and the order. Restyle only |
| 10 | Ten sports; 30, 45, 60 or 75 minutes; at least two training days | Eleven launch sports and "Other"; 30, 45 or 60; 2 to 4 Sessions a week | Keep the domain's lists and limits |
| 11 | A "building your plan" bar on a timer, with four steps ticking | The Program reveal | No invented progress. A building state shows only while the app is really working |
| 12 | Day tags: Sport day, Training day, Recovery day, Rest day | Day type: rest, Session, Activity, hard Activity | Keep the domain's Day types and their words |
| 13 | Sessions in one red; no colour per type | Ticket 45 colours Sessions by type | **Decided:** the type is words in a neutral tag; the type colours are dropped |
| 14 | Month marks: done, planned, missed, Activity | Also hard Activity and low Check-in | Keep every mark the app has. "Missed" appears only if the read model says so |
| 15 | Three dashboard heroes and two week layouts (prototype "tweaks") | | Use the defaults: **Poster** and **Rows** |
| 16 | Weekly load as bars with a verdict | Load per week and "your usual" on Progress | Same numbers and wording as Progress, no "Example values" |
| 17 | Water of 3.0 L, +250 and +500 | A drinks target from the rules | The rules' target and the app's amounts |
| 18 | Meals guidance, water, one card per meal, Another idea | Also unlock setup, Nutrition off, dietitian and energy-intake prompts, Advice | All stay |
| 19 | Today is the dashboard only | Also suggestions, rest notice, reminder and week-4 prompts, timeline, unlock card | Safety and prompt cards stay. Ticket 58 decides where each sits; the timeline's content must not be lost |
| 20 | New English copy ("Well played", "Run down") | Reviewed wellness copy in EN and EL | New strings go through the usual rules: wellness wording, both languages, Vang's sign-off |

## Order of work

1. **Foundations:** tokens and light-only theme (54), type (55), UI kit (56).
2. **Navigation and Today:** tabs (57), Today (58), Add (59), change questions (60).
3. **Screens:** Calendar Day (61), Week and Month (62), Meals (63), Session (64), onboarding (65), everything else (66).
4. **Review:** whole-app pass (67).

Tickets 54 to 56 change how every screen looks at once, so the app is in a mixed state until about ticket 66. Release when that is acceptable; the redesign does not block the friends test (ticket 46), and nothing here needs a payment method.

## Testing

- Behaviour keeps being tested through the existing seams. A restyle must not need API changes.
- Each ticket that moves layout updates the visual baselines: macOS locally, Linux from the CI artifact (`apps/web/e2e/visual.spec.ts`). Dark baselines are deleted in ticket 54.
- The accessibility checks in the journeys and `e2e:ui` stay on for every changed screen.
- Greek screens are checked on a phone-width view after each screen ticket: large headings and uppercase kickers are the likely breakage.
