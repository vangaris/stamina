# 51: Training style in onboarding, and the fallback note on the plan

**What to build:** A skippable onboarding step to choose a training style, and a plain note on the plan when a style could not be applied to a slot.

**Blocked by:** 43: Training styles and Olympic lifts

**Status:** done

**Phase:** A (owner-only; nothing here needs a payment method)

**Roadmap week:** after 43 (Calendar epic)

## Why

Ticket 43 shipped the style end to end through Settings. Two pieces were left: the onboarding step (held on the device until consent, like the exercise-dislike picks, if it needs health data; a style is a preference, so it can be saved once the profile exists) and surfacing `styleFallback` (a week where a main-strength pool was too thin for the style) as a short wellness-worded note.

## To do (agent)

- [x] A skippable onboarding step chooses a style and saves it after the profile
- [x] The plan shows a note when `styleFallback` is true, in EN and EL
- [x] **`/code-review`** run and its findings fixed

## Notes

- Split out of ticket 43 on 2026-11-20.
- Started while ticket 43 is still open: its only unticked box is the physio review, and nothing here depends on it.
- The flag is stored per Session (`session.style_fallback`, migration `0030`) and copied wherever `limited` is; weeks stored before it read as `false`. Migration `0030` and the new EN/EL strings (`onboarding.style`, `program.block.styleFallback`) need Vang's sign-off.
- A style that fails to save during onboarding does not block it; Settings can set it later.
- Also fixed: "No style" could not be picked again in Settings (the select's placeholder is disabled), and `main` failed the Greek sentence-case test since ticket 48 («Ημερολόγιο» added to the screen names).
