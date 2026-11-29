# Friends test: open decisions, GDPR items and mismatches

> **Not legal advice.** Prepared 2026-11-29 from the repository. It does not say what the law requires of a small friends test, or that the test is exempt from anything. "Decision" is for Vang: go, no-go or what must happen first.

## 1. Conflicts with earlier decisions (found while drafting)

These were not part of the 2026-11-29 scoping questions. Decide them before any invite.

| # | Conflict | Source | Choices | Decision |
|---|---|---|---|---|
| A | "No real users until a licensed physio or sports physician has signed off the screening, outcomes, stop flags, never-advise list and disclaimers." Hiding tournament preparation does not cover this | `docs/mvp-plan.md`, launch gate in the physio section | Get the sign-off first; or decide in writing that the friends test is outside this gate and accept the risk to friends | |
| B | "A licensed dietitian signs off the rules." Several nutrition values in the rules are marked for dietitian review | `docs/mvp-plan.md`, nutritionist section; `packages/domain/src/config.ts` | Get the sign-off; or keep friends off Meals (not built: there is no switch for this); or decide in writing to go without it | |
| C | The free API host "does not promise EU processing, which is fine for the owner alone and not for real users' health data" | `docs/infra.md`, "API host" | Wait for an EU-guaranteed host (the noted option needs a billing account); or decide in writing to accept it and tell friends | |
| D | Each active user gets 3 invite codes (`INVITES_PER_ACTIVE_USER`), so 2 to 5 friends can bring in more people | `apps/api/src/invites/list-invites.ts` | Turn user invites off for the test (a small code change); or rely on asking friends not to share, and watch the `invite` table | |

I found no record that either professional review has happened (ticket 23's go/no-go box is unticked). If one has, record it and correct the friends notice.

## 2. GDPR items still open

Decision ticket `.scratch/mvp-plan/issues/05-gdpr-health-data.md` researched a **public launch** and found these needed before it. Whether and how each applies to a friends test is a legal question this repository does not answer.

| # | Item | Where it stands | Decision |
|---|---|---|---|
| 1 | Data protection impact assessment (DPIA); the research found it mandatory before launch for this kind of health profiling | No final DPIA found; ticket 23 lists it | |
| 2 | Records of processing (Art. 30) | None found | |
| 3 | Processor agreements (Art. 28): Neon, Cloudflare, Brevo, Sentry, Backblaze, GitHub, and Google if its sign-in is used | Not recorded; ticket 23 lists processor agreements | |
| 4 | Basis for transfers outside the EU (Art. 44 on), for each processor that may process outside it | Not recorded. See conflict C | |
| 5 | A 72-hour breach procedure, and access to the Greek authority's reporting portal | Not written; ticket 23 lists portal access | |
| 6 | Privacy notice and terms reviewed | The launch drafts in this folder are unreviewed and have blanks; the friends notice is a new, shorter draft | |
| 7 | A contact address for data requests | Not chosen | |
| 8 | Whether a DPO is needed (document the judgement) | Not recorded | |
| 9 | Retention periods written down and matched to what the services do | See mismatches 4 and 5 | |

## 3. Mismatches between what people are told and how the test runs

| # | Text says | What the repository shows | Proposed fix | Decision |
|---|---|---|---|---|
| 1 | In-app consent: health data is kept "in the EU, encrypted" | The database is in Frankfurt, but the free server may process data elsewhere, and GitHub's job reads the database to back it up. Only Screening answers are encrypted by the app; I did not check each provider's encryption at rest | Reword the consent in EN and EL and raise its text version, so people are asked again. This is safety-critical copy | |
| 2 | Privacy draft: "Access is limited to you by row-level security" | Row-level security separates users from each other. Whoever runs the database can read it, and holds the key to the Screening answers. Screening results and excluded body areas are not field-encrypted | Fix the launch draft before it is used; the friends notice already says this | |
| 3 | Privacy draft: Cloudflare Workers AI picks exercises and writes meal ideas | The friends test runs with AI off | Leave it out of the friends notice (done). Confirm `AI_PROVIDER` is unset on the live server | |
| 4 | Privacy draft and `docs/data-rights.md`: deleted data leaves backups within 30 days | The prune hides files older than 30 days; the bucket rule deletes hidden files a day later, and only runs once ticket 24 is set up | Say "about a month" (done in the friends notice); check it in ticket 24 | |
| 5 | Privacy draft: unused accounts are deleted after 24 months with a warning | This needs the Brevo settings on the live Worker, set by hand; without them nobody is warned or deleted (`docs/data-rights.md`) | Confirm the settings, or remove the promise | |
| 6 | Privacy draft's processor list | It leaves out GitHub (backup job and daily summary) and the push and sign-in providers | The friends notice lists them (done) | |
| 7 | In-app consent: "never sent to AI providers or to analytics" | True with AI off; there is no third-party analytics | No change for this test | |

Not checked: the live server's settings, provider contracts and regions beyond what the repository records, and whether Google sign-in is configured in production.
