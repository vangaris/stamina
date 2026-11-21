# 48: Merge Today into the Calendar's Day view

**What to build:** Today stops being a separate tab: the Calendar's Day view for today holds what Today holds (the Check-in, the water bar, suggestions, the timeline, "I played"), `/today` redirects to the Calendar, and the Calendar opens on the Day view.

**Blocked by:** 37: Remove the Session slider and merge Today

**Status:** done

**Phase:** A (owner-only; nothing here needs a payment method)

**Roadmap week:** after 37 (Calendar epic)

## Why

Ticket 37 removed the Session slider and tab but left Today alone: folding it into the Day view touches far more than the slider did. About twenty e2e specs assert the `/today` URL (29 assertions), and `RoutePath.Today` is the destination of onboarding, the Program reveal, the safety screens, the stop flags, the install guide and the push notification (`PUSH_DEFAULT_URL`). The Day view built in ticket 36 shows only the read model's cells, so it does not hold the Check-in, water, suggestions or "I played" yet.

## Scope

- The Day view of today embeds `TodayContainer` (or the pieces it is made of) in place of the plain Session card; other days keep the read-model view. One `h1` per page: the Calendar's, not Today's.
- `/today` redirects to `/calendar`; the Calendar opens on the Day view; the Today tab is removed and the tab bar has Calendar, Meals and Progress.
- Every route that sends a person to `RoutePath.Today` (list in `docs/designs/calendar-first-program.md`, ticket 37) is checked, and the e2e specs that assert `/today` are moved to the Calendar.
- Visual baselines for the changed tab bar and screens are refreshed (macOS here, Linux from the CI artifact).

## Rules that apply

- Nothing the person can do on Today today (Check-in, water, "I played", suggestions, reminders, the week link, Settings) may be lost.
- Every string exists in EN and EL; Greek copy needs Vang's sign-off.

## To do (agent)

- [x] **Design note:** how the Day view holds Today (embed or extract) and which route replaces `/today` for each exit (embed; every exit goes to the Calendar)
- [x] The Day view of today shows everything Today showed, and `/today` redirects to the Calendar
- [x] The Today tab is gone and the Calendar opens on the Day view
- [x] The e2e specs, the push-notification default URL and the visual baselines are updated (macOS baselines here; the Linux ones come from CI, and the Today ones are deleted)
- [x] **`/code-review`** run and its findings fixed

## Notes

- Design: `TodayContainer` is embedded as it is (new `embedded` prop drops its `h1`, so the page has one) in the Day view when the day is today; other days keep the read-model card. Every exit that sent people to `RoutePath.Today` (onboarding, reveal, install guide, safety, stop flags, Week's back link, the Session screen, the safety guard) now goes straight to `RoutePath.Calendar`, and `/today` stays as a redirect for old links and bookmarks. `PUSH_DEFAULT_URL` is `/calendar`. The tab bar is Calendar, Meals, Progress; `RouteName.Today`, `TabId.Today`, `TodayPage` are gone.
- Copy changed (Greek needs Vang's sign-off): "Continue to the Calendar" (reveal), "Back to the Calendar" (Week and Session back links).
- A saved change inside the Day view reads the Calendar again without the loading state (`refresh`), so the embedded Today keeps its place.
- Split out of ticket 37 on 2026-11-20. Ticket 37 gave the Calendar the plan advice button and the Session advice button the slider had.
