import type { Db } from '../db/types.ts';
import { deleteInactiveAccounts } from './delete-inactive-accounts.ts';
import type { InactivitySweepDeps, InactivitySweepResult } from './types.ts';
import { warnInactiveAccounts } from './warn-inactive-accounts.ts';

/**
 * One inactivity run at `now` (the scheduled trigger calls it next to the reminder sender):
 * accounts unused for `INACTIVITY_LIMIT_MONTHS` minus the `INACTIVITY_WARNING_DAYS` window get a
 * warning email, and accounts whose warning is `INACTIVITY_WARNING_DAYS` old and who have not come
 * back are deleted with everything they own.
 * Opening the app in between clears the warning (`GET /me`), so a returning person is never
 * deleted. Without an email channel or a sign-in address nobody is warned, and so nobody is
 * deleted. `db` must be the owner connection. The result is counts only; nothing about who.
 */
export async function sweepInactiveAccounts(
  db: Db,
  deps: InactivitySweepDeps,
): Promise<InactivitySweepResult> {
  const warnings = await warnInactiveAccounts(db, deps);
  const deleted = await deleteInactiveAccounts(db, deps.now);
  return { ...warnings, deleted };
}
