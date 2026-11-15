# 27: Design polish, visual review and the rest of the UX to-do

**What to build:** What is left after ticket 26's first five parts: the screens that still need the redesign, a visual review of every main screen (light, dark and Greek) by Vang, and the open decisions. Ticket 26 stays open for its own boxes; this ticket is the to-do for everything else.

**Blocked by:** none (the decisions below are Vang's)

**Status:** ready-for-agent

**Phase:** A (owner-only; nothing here needs a payment method)

**Roadmap week:** after 26

## To do (agent)

- [ ] **Screenshots for review:** every main screen at 375 x 667 in light, dark and Greek (Sign in, Invite, onboarding steps, Today, Session, Meals, Progress, Settings, Check-in, Week), sent to Vang in one pass; list what looks wrong
- [ ] **Dashboard water bar:** water (250 / 500 ml quick-add and the day's total) on Today without scrolling at 375 x 667, shown only once Meals are unlocked
- [ ] **Settings audit:** long list at phone width; group it (sections or a slider) so each task is one tap
- [ ] **Stop-flag and Check-in cards:** restyle to the quiet card language without changing their wording (safety copy: Vang's sign-off note in the PR)
- [ ] **Greek check on every screen:** no truncation of long labels (about 20 percent longer than English), the full Greek journey passes with axe
- [ ] **Pending from 26:** run `/code-review` on the combined UX work and fix what it finds
- [ ] **Visual regression guard:** a Playwright screenshot check for the four tabs at phone width (light and dark), so a layout change is seen before it merges

## Decisions for Vang

- [ ] **One idea per screen in onboarding?** Today each step holds several questions (sport, play days, intensity, duration). Splitting them means 8 to 10 short screens, option cards for single choice and tiles for multi choice, and changes to the 16 onboarding specs. Yes, no, or only for the sport step?
- [ ] **A "What do you want help with?" step** (Training, Food, Recovery, Hydration, Sleep, Match days): what would the answers change in the product? Without an answer it stays out
- [ ] **Apple sign-in:** today it is the emailed code and Google. Adding Apple needs an Apple developer account (Phase B). Keep two buttons?
- [ ] **Read the Greek drafts:** `sessionTab.*`, `meals.meal.day.*`, `today.upNext` (and the legal drafts in `docs/legal/`)
- [ ] **Claude Design:** bring back the screens from `docs/design/notion-style-prompt.md` if you want them compared with the build

## Notes

- Created 2026-11-15 from Vang's request in chat. The design system itself (tokens in `packages/tokens`, the UI kit in `packages/ui`, axe and 44 px checks in Playwright) is in place; what is open is layout, review and the decisions above.
- The UI kit is Vue, so Claude Design's React-based design-system sync does not apply (`design-sync` needs a React package with a `dist/`); the brief in `docs/design/` is the hand-off instead.
