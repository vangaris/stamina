# Friends test runbook

For ticket 46: 2 to 5 adult friends in the EU/EEA, no payment method, AI off. **Not yet rehearsed on the live app.** Never paste connection strings, keys or a friend's data into a ticket, PR, chat or log.

## Before the first invite

- [ ] Every decision in [friends-test-open-items.md](legal/friends-test-open-items.md) is recorded, and nothing says no-go
- [ ] Ticket 24 is done: a nightly backup has run and a restore test passed ([backups.md](backups.md))
- [ ] The stop-flag fix is released: a follow-up safety question is kept when the sheet is closed while the report is sending. Known gap, to decide first: after a **new pain** report, closing the sheet before answering means its question is never asked again
- [ ] Ticket 53 is merged; Vang's sign-offs are given; the release is live; `AI_PROVIDER` is not set on `stamina-api`
- [ ] The friends notice has no brackets, marks or draft box, and Vang approved it
- [ ] Vang went from invite to first week with a second email, then exported and deleted that account

## Connection for the commands

Use the production **direct** connection string (Neon console > Connect > branch `main`, pooling off). It reads and changes everyone's data. Set it for one terminal window without saving it in shell history, and close the window afterwards:

```bash
read -rs DATABASE_URL && export DATABASE_URL
```

## Add a friend

1. Send the notice. Wait until they say they read it and want to join.
2. Make one code and send it with the web address, to that person only:

   ```bash
   pnpm --filter @stamina/api --silent invites:create 1
   ```

3. Write down in a private list outside the repository: who, the date, the code, the notice version.

**Watch the group size.** An active friend is shown 3 codes of their own (open decision D). This counts people with a profile and codes still open:

```bash
psql "$DATABASE_URL" -c "select (select count(*) from profile) as people, (select count(*) from invite where redeemed_at is null) as open_codes"
```

To cancel a code nobody used (replace `CODE`):

```bash
psql "$DATABASE_URL" -c "delete from invite where code = 'CODE' and redeemed_at is null"
```

## Requests about data

Make sure the request comes from the person's sign-in email address. Note the date, answer promptly and no later than one month.

| Request | Do |
|---|---|
| Copy of their data | They download it in Settings (JSON, and CSV of logs). There is no operator export command; if they cannot sign in, solve the sign-in problem first, and record it if you cannot |
| Delete their account | Ask them to use Settings. To do it for them, follow "Remove a friend" |
| Withdraw health consent | They do it in Settings. Processing stops; their data stays until deleted |
| Correct something | They edit it in the app where possible. Otherwise decide case by case and note what you changed |

## Remove a friend

This cannot be undone, except by restoring everyone's database. Check the address twice.

1. Find their ID. Expect exactly one row:

   ```bash
   psql "$DATABASE_URL" -v email='friend@example.com' <<'SQL'
   select id from neon_auth."user" where email = :'email';
   SQL
   ```

2. **First add the ID and date to the deletion list** (below).
3. Cancel their unused codes now, because deleting them removes the link (replace `ID`):

   ```bash
   psql "$DATABASE_URL" -c "delete from invite where issuer = 'ID' and redeemed_at is null"
   ```

4. Delete the app data. The rows they own go with it. Expect `DELETE 1`:

   ```bash
   psql "$DATABASE_URL" -c "delete from app_user where id = 'ID'"
   ```

5. Remove the sign-in account in the Neon console (the Auth users of branch `main`).

## Deletion list

A restore brings deleted people back, so keep a private list, outside the repository and the database, of every deleted account's ID and date. Keep an entry until no backup from before it remains (about a month).

A friend who deletes their account themselves leaves **no record to add**. Ask friends to tell you when they do. Before every deletion and at least weekly, save the current IDs privately, so that after a restore you can compare:

```bash
psql "$DATABASE_URL" -At -c "select id from app_user order by id"
```

An ID that was in an earlier list and is missing now was deleted. Delete these lists after about a month. This is a manual gap: something deleted between your last list and a restore can come back unnoticed.

## Restore

1. Take the app out of use first: tell friends to stop.
2. Follow "Restore by hand" in [backups.md](backups.md), into a **new, empty** database.
3. Run steps 3 and 4 of "Remove a friend" on the restored database for every ID on the deletion list.
4. Only then point production at it and redeploy, as that section describes. You need the original Screening encryption key.
5. Tell friends what period of entries may be lost.

## If something goes wrong

If you think someone's data was seen, lost or changed by someone who should not have: stop sharing invites, note what you know and when you learned it, and act at once. GDPR sets a **72-hour** limit for notifying the authority of notifiable breaches; whether to notify, and whom to tell, is open item 5, so settle it before the test starts. If a friend reports pain, an injury or a plan that looks unsafe, tell them to stop and get medical advice, and pause invites until you understand it.

## Ending the test

Tell friends in advance, give them time to download their data, then remove each account, the sign-in accounts and, after the last one, let backups age out.
