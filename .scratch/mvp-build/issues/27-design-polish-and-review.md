# 27: Design polish, visual review and the rest of the UX to-do

**What to build:** What is left after ticket 26's first five parts: the screens that still need the redesign, a visual review of every main screen (light, dark and Greek) by Vang, and the open decisions. Ticket 26 stays open for its own boxes; this ticket is the to-do for everything else.

**Blocked by:** none (the decisions below are Vang's)

**Status:** done

**Phase:** A (owner-only; nothing here needs a payment method)

**Roadmap week:** after 26

## To do (agent)

- [x] **Screenshots for review:** every main screen at 375 x 667 in light, dark and Greek (Sign in, Invite, onboarding steps, Today, Session, Meals, Progress, Settings, Check-in, Week), sent to Vang in one pass; list what looks wrong
- [x] **Dashboard water bar:** water (250 / 500 ml quick-add and the day's total) on Today without scrolling at 375 x 667, shown only once Meals are unlocked
- [x] **Settings audit:** long list at phone width; group it (sections or a slider) so each task is one tap
- [x] **Stop-flag and Check-in cards:** restyle to the quiet card language without changing their wording (safety copy: Vang's sign-off note in the PR)
- [x] **Greek check on every screen:** no truncation of long labels (about 20 percent longer than English), the full Greek journey passes with axe
- [x] **Pending from 26:** run `/code-review` on the combined UX work and fix what it finds
- [x] **Visual regression guard:** a Playwright screenshot check for the four tabs at phone width (light and dark), so a layout change is seen before it merges

## Decisions for Vang

- [x] **One idea per screen in onboarding?** Decided 2026-11-17: only the sport step, as option cards; the other steps stay as they are until the sport step has been seen. (Today each step holds several questions; splitting all of them means 8 to 10 short screens and changes to the 16 onboarding specs.)
- [x] **A "What do you want help with?" step:** decided 2026-11-17: out. Nothing in the product changes with the answers yet.
- [x] **Apple sign-in:** decided 2026-11-17: out for now; keep the emailed code and Google (Apple needs an Apple developer account, Phase B).
- [x] **Read the Greek drafts:** `sessionTab.*`, `meals.meal.day.*`, `today.upNext` (and the legal drafts in `docs/legal/`). Approved as written by Vang on 2026-11-19, with the later drafts from tickets 28, 30 and 31 in `.scratch/mvp-build/greek-review.md`; no changes.
- [x] **Claude Design:** bring back the screens from `docs/design/notion-style-prompt.md` if you want them compared with the build. Out of scope, 2026-11-19: not needed now; the brief stays in `docs/design/` if it is wanted later.

## Notes

- Created 2026-11-15 from Vang's request in chat. The design system itself (tokens in `packages/tokens`, the UI kit in `packages/ui`, axe and 44 px checks in Playwright) is in place; what is open is layout, review and the decisions above.
- The UI kit is Vue, so Claude Design's React-based design-system sync does not apply (`design-sync` needs a React package with a `dist/`); the brief in `docs/design/` is the hand-off instead.
