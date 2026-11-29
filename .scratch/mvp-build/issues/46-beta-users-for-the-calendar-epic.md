# 46: Beta users for the Calendar epic

**What to build:** A friends test: 2 to 5 close friends of Vang use the live app, free of charge, knowing what happens to their data and what is not reviewed yet.

**Blocked by:** 24: Backblaze B2 backups, restore test and OpenTofu state, 53: Hide tournament preparation until it is reviewed

**Status:** in-progress

**Phase:** friends test (between Phase A and Phase B; nothing may need a payment method; see the spec, "Phases")

**Roadmap week:** after 45

## Why

Vang wants to use the app with some friends, not as a production service, without spending money. Ticket 21 (beta operations) is not edited.

## Decisions (Vang, 2026-11-29)

- **Group:** 2 to 5 close friends. Each is an adult living in the EU/EEA, which the app already requires.
- **Backups:** nightly B2 backups and one passed restore test (ticket 24) come before the first invite.
- **Safety:** tournament preparation is hidden until a physio has reviewed its load cap and taper (ticket 53). The Olympic lifts stay off (ticket 43).
- **Privacy:** a short friends notice in EN and EL, drafted from `docs/legal/`, plus a list of the GDPR items still open. It is not legal advice and does not make the test exempt from anything.
- **AI:** off (`AI_PROVIDER` unset), rules and templates only. So no AI quota per friend is needed, and no health data or friend data goes to an AI provider. (Proposed default; Vang was not asked.)
- **Left out of this test:** beta metrics, subscriptions, an EU-guaranteed API host (ticket 23).

## To do (agent)

- [ ] A friends notice in EN and EL says, in plain words: who runs the app and how to reach them; that it is a hobby test; what is collected, including health data; that Vang runs the database and what Vang can read there (Screening answers are encrypted with a key Vang holds); the processors and where they are; that the free API host does not guarantee processing in the EU; how long backups keep data; that data can be lost; which safety numbers are unreviewed; how to export, delete and withdraw. It has no blanks
- [x] The consent text and the privacy draft are checked against how the friends test really runs (the consent says health data is kept in the EU), and every difference is fixed or listed for Vang
- [ ] A list of the GDPR items still open (starting from decision ticket 05: DPIA, records of processing, processor agreements, transfers outside the EU, breach steps, retention) with Vang's decision on each
- [x] A one-page runbook: make invite codes, add or remove a friend, handle an export or deletion request, restore a backup and re-apply deletions

## To do (Vang)

- [ ] Vang decides conflicts A to D in `docs/legal/friends-test-open-items.md` (the two expert sign-off gates, the API host, invite codes users can share)
- [ ] Vang approves the friends notice and records a go or no-go on the open GDPR items
- [ ] Vang's outstanding sign-offs are given: migrations, Greek copy, health-wording detector and matcher words
- [ ] The latest release is live with `AI_PROVIDER` unset, after a manual or nightly backup
- [ ] With a second email, Vang goes from invite to a first week on the live app, then exports and deletes that account
- [ ] Each friend has read the notice before getting an invite code

## Notes

- Created 2026-11-20 by ticket 33. Scoped 2026-11-29.
- 2026-11-29, drafted: `docs/legal/friends-notice.{en,el}.md`, `docs/legal/friends-test-open-items.md`, `docs/friends-test.md` (runbook; its commands have not been run against the live database, and no restore has been rehearsed). The notice box stays open: name, contact, Brevo region, version and date are blanks, and the Greek needs Vang's read. The GDPR box stays open until Vang records decisions. The consent and privacy mismatches are listed, not fixed.
- Drafting found four conflicts the scoping did not ask about (A to D in the open items). No invite should go out before they are decided.
