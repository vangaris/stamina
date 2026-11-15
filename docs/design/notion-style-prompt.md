# Prompt: Notion-style UX for Stamina

Paste everything under the line into Claude Design. Companion to `ux-pass-brief.md` (tokens and rules). Source ticket: `.scratch/mvp-build/issues/26-ux-pass-and-dashboard.md`.

**Where this prompt differs from the product today** (decide before building; the prompt below is kept as Vang wrote it):

- **Sign-in:** the app offers an emailed one-time code and Google (`docs/auth.md`). There is no Apple sign-in, and "Log in with email" is a code flow. Four stacked buttons would need Apple added (a Phase B-style account setup) or dropped to two or three.
- **Sports:** the launch sports are padel, tennis, beach volleyball, kitesurfing, windsurfing, basketball, five-a-side football, running, CrossFit, Hyrox and calisthenics, plus "Other" (`LaunchSport`). Football, tennis, running and basketball in the prompt are examples; use the real list in the build.
- **"What do you want help with?"** (Training, Food, Recovery, Hydration, Sleep, Match days) is a new onboarding step. Today onboarding asks for a Goal, the week and equipment, and Nutrition unlocks later. Building this step means a product decision first (what the answers change), so treat screen 3 as a design exploration, not a committed feature.
- **Onboarding has no tab bar already** (consistent with the prompt); the Safety screens (consent, screening, referral) must keep their exact wording.

---

Design Stamina's mobile screens (375 x 812, light and dark) in the calm, minimal style of Notion's mobile onboarding. Stamina is an AI coach that plans training, food and recovery around the sport a person plays.

### Visual language to copy

- **Quiet canvas.** Warm off-white page (`bg`), white or lightly raised cards (`surface`), hairline 1 px borders (`border`), almost no shadow. Lots of empty space; one idea per screen.
- **Big, friendly, left-aligned headline** (2xl, medium weight, `text`), with a lighter second line or sentence underneath (`text-muted`), e.g. "What sport do you play?" / "Pick one. You can change it later."
- **One primary action, pinned at the bottom.** Full-width pill button above the safe area. Disabled and softened until the person has chosen something, then solid `accent`. Label is a verb: "Continue", "Start".
- **Light chrome.** Round back button (44 x 44 px) top-left, a plain-text "Skip" top-right. No heavy headers, no tab bars during onboarding.
- **Option cards.**
  - _Single choice_ (like "For my team / personal / school"): full-width rounded card, small friendly illustration on the left, a bold label and a one-line muted description on the right. Selected = `accent` border, `accent-soft` fill, check mark.
  - _Multi choice_ (like "areas of interest"): two-column grid of square-ish tiles, a simple line icon top-left, label bottom-left. Tap toggles; selected tiles get the same accent treatment. "Select as many as you want" shown under the headline.
- **Stacked full-width outlined buttons** for sign-in options (Google, Apple, email), each with its brand icon on the left and centered label. Equal height, 44 px minimum, 0.75 rem gap.
- **Illustration style.** Black line art with one or two flat accent colours, playful and human, never stock photography. One hero illustration on the sign-in screen; small spot illustrations on option cards.
- **Legal footer.** Tiny `text-muted` centered text at the bottom of the sign-in screen linking Terms and Privacy.

### Screens to produce

1. **Sign in:** logo, headline "Train for the sport you play." with a muted "Log in to your Stamina account", hero illustration, four stacked outlined buttons, legal footer.
2. **What do you play?** single-choice cards (football, basketball, tennis, running, other), disabled Continue until one is picked.
3. **What do you want help with?** multi-choice 2-column tiles (Training, Food, Recovery, Hydration, Sleep, Match days), Skip top-right, Continue pinned.
4. **Dashboard (Today)** restyled in the same language: glanceable rounded cards (today's Session with a Start pill, next Session, week Load, water with 250 ml / 500 ml quick-adds, Check-in with three one-tap answers), everything visible at 375 x 667 without scrolling.
5. **Session tab** as a swipeable slider of Session cards (day, focus, minutes, done state, Start or Review), dots under it, empty state "Your week is being built".

### Rules to keep

- Tap targets at least 44 x 44 px; visible 2 px focus ring (`--st-color-focus`) on everything; AA contrast in light and dark; honour reduced motion.
- Every main action is one tap or one swipe; no long scrolling for a primary task.
- Greek strings run about 20 percent longer: cards and buttons must grow, never truncate.
- Numbers (Load, minutes, sets) are placeholders labelled as examples; the rules engine owns the real ones.
- Use only the project tokens (system UI font; sizes xs to 3xl; radius md, lg, pill; motion 150 and 250 ms; colour roles in `docs/design/ux-pass-brief.md`).

### Deliverable

The five screens in light and dark, plus the option card and tile in their states (default, selected, focused, disabled) and the pinned Continue button (disabled, enabled). Short notes on anything that needs more than one tap.
