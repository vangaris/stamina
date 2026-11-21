import type { UserExport } from '@stamina/contracts';
import { getTableName, isTable, sql, type SQL } from 'drizzle-orm';
import { getTableConfig, type PgTable } from 'drizzle-orm/pg-core';
import * as schema from '../../src/db/schema.ts';
import type { Db } from '../../src/db/types.ts';
import { queryRows } from './query-rows.ts';

/** A table with at least one column that points at a person, and the names of those columns. */
export interface UserOwnedTable {
  name: string;
  table: PgTable;
  /** `user_id` and any other column that is a foreign key to `app_user` (or `app_user.id` itself). */
  ownerColumns: string[];
}

const APP_USER = getTableName(schema.appUser);
const USER_ID_COLUMN = 'user_id';

/**
 * Every table of the schema that holds something about a person: it has a `user_id` column, a
 * foreign key to `app_user`, or is `app_user` itself. Found from the schema, so a table added
 * later is picked up without anyone remembering to list it.
 */
export function findUserOwnedTables(): UserOwnedTable[] {
  return Object.values(schema)
    .filter(isTable)
    .flatMap((table) => {
      const config = getTableConfig(table);
      const ownerColumns = config.columns
        .filter(
          (column) =>
            column.name === USER_ID_COLUMN ||
            config.foreignKeys.some((key) => {
              const { columns, foreignTable } = key.reference();
              return getTableName(foreignTable) === APP_USER && columns.includes(column);
            }),
        )
        .map((column) => column.name);
      if (config.name === APP_USER) ownerColumns.push(schema.appUser.id.name);
      return ownerColumns.length === 0 ? [] : [{ name: config.name, table, ownerColumns }];
    });
}

/** Where a user-owned table is in the export: a top-level key of `UserExport`, or why it is not there. */
export type ExportCoverage = { exportedAs: keyof UserExport } | { notExportedBecause: string };

/**
 * The decision, for every user-owned table, of where `GET /me/export` holds it. A table that is
 * not here fails `export-completeness.test.ts`: whoever adds a table must say where its rows are
 * exported, or why they are not.
 */
export const EXPORT_COVERAGE: ReadonlyMap<PgTable, ExportCoverage> = new Map<
  PgTable,
  ExportCoverage
>([
  [
    schema.appUser,
    {
      notExportedBecause:
        'The account row is the person’s own ID (the sign-in account’s) and two activity timestamps; the Neon Auth account stays and is not ours to export.',
    },
  ],
  // Only the codes the person issued (`issuer`); the one they redeemed is the founder's, and its link to them (`redeemed_by`) is nulled when they are deleted.
  [schema.invite, { exportedAs: 'invitesIssued' }],
  [schema.feedback, { exportedAs: 'feedback' }],
  [schema.profile, { exportedAs: 'profile' }],
  [schema.consent, { exportedAs: 'consents' }],
  [schema.screening, { exportedAs: 'screenings' }],
  [schema.sportRequest, { exportedAs: 'sportRequests' }],
  // `program` is only the current week; every stored row (all Blocks, weeks and Session revisions) is in `programHistory`.
  [schema.program, { exportedAs: 'programHistory' }],
  [schema.block, { exportedAs: 'programHistory' }],
  [schema.session, { exportedAs: 'programHistory' }],
  [schema.sessionExercise, { exportedAs: 'programHistory' }],
  [schema.setLog, { exportedAs: 'setLogs' }],
  [schema.sessionLog, { exportedAs: 'sessionLogs' }],
  [schema.activity, { exportedAs: 'activities' }],
  [schema.activityCancel, { exportedAs: 'activityCancels' }],
  [schema.checkin, { exportedAs: 'checkins' }],
  [schema.waterLog, { exportedAs: 'waterLogs' }],
  [schema.mealLog, { exportedAs: 'mealLogs' }],
  [schema.mealIdeaDay, { exportedAs: 'mealIdeaDays' }],
  [schema.weighIn, { exportedAs: 'weighIns' }],
  [schema.stopFlag, { exportedAs: 'stopFlags' }],
  [schema.reminder, { exportedAs: 'reminder' }],
  [schema.exerciseDislike, { exportedAs: 'exerciseDislikes' }],
  [schema.exerciseLike, { exportedAs: 'exerciseLikes' }],
  // A suggestion and the person's decision on it are exported together.
  [schema.adaptation, { exportedAs: 'adaptations' }],
  [schema.adaptationDecision, { exportedAs: 'adaptations' }],
  [schema.changeSet, { exportedAs: 'changeSets' }],
  [schema.changeSetItem, { exportedAs: 'changeSets' }],
  [schema.changeSetUndo, { exportedAs: 'changeSets' }],
]);

/** How many rows of each user-owned table point at `userId`, read as the table owner (no row-level security). */
export async function countUserRows(db: Db, userId: string): Promise<Record<string, number>> {
  const counts: Record<string, number> = {};
  for (const { name, ownerColumns } of findUserOwnedTables()) {
    const owned: SQL = sql.join(
      ownerColumns.map((column) => sql`${sql.identifier(column)} = ${userId}`),
      sql` or `,
    );
    const [row] = await queryRows<{ n: number }>(
      db,
      sql`select count(*)::int as n from ${sql.identifier(name)} where ${owned}`,
    );
    counts[name] = row?.n ?? 0;
  }
  return counts;
}
