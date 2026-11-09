import { ApiPath, HttpMethod, HttpStatus, userExportSchema } from '@stamina/contracts';
import { getTableName } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  exportHolds,
  seedEveryUserTable,
  startDataRightsApi,
} from './support/data-rights-fixtures.ts';
import type { FixtureUser } from './support/safety-fixtures.ts';
import { EXPORT_COVERAGE, countUserRows, findUserOwnedTables } from './support/user-data-tables.ts';

describe('the export and deletion cover every user-owned table', () => {
  let rig: Awaited<ReturnType<typeof startDataRightsApi>>;
  let user: FixtureUser;
  beforeAll(async () => {
    rig = await startDataRightsApi();
    user = await seedEveryUserTable(rig.api, rig.setClock);
  });
  afterAll(() => rig.close());

  it('says where every user-owned table is exported, or why not (add a table here when you add one to the schema)', () => {
    const owned = findUserOwnedTables().map(({ table }) => table);

    const unmapped = owned.filter((table) => !EXPORT_COVERAGE.has(table)).map(getTableName);
    const stale = [...EXPORT_COVERAGE.keys()]
      .filter((table) => !owned.includes(table))
      .map(getTableName);

    expect(unmapped).toEqual([]);
    expect(stale).toEqual([]);
  });

  it('seeds a row in every user-owned table, so the checks below see them all', async () => {
    const counts = await countUserRows(rig.api.db, user.userId);

    const empty = Object.entries(counts)
      .filter(([, count]) => count === 0)
      .map(([name]) => name);
    // `invite` links to a person only when they redeemed one; the profile flow does, so it is seeded too.
    expect(empty).toEqual([]);
  });

  it('GET /me/export holds what every exported table has', async () => {
    const response = await user.call(HttpMethod.Get, ApiPath.MeExport);
    expect(response.status).toBe(HttpStatus.Ok);
    const exported = userExportSchema.parse(await response.json());

    const missing = findUserOwnedTables().flatMap(({ name, table }) => {
      const coverage = EXPORT_COVERAGE.get(table)!;
      return 'exportedAs' in coverage && !exportHolds(exported, coverage.exportedAs)
        ? [`${name} -> ${coverage.exportedAs}`]
        : [];
    });
    expect(missing).toEqual([]);
  });

  it('DELETE /me leaves no row of the person in any user-owned table', async () => {
    const bystander = await seedEveryUserTable(rig.api, rig.setClock);
    const before = await countUserRows(rig.api.db, bystander.userId);

    const response = await user.call(HttpMethod.Delete, ApiPath.Me);

    expect(response.status).toBe(HttpStatus.NoContent);
    const after = await countUserRows(rig.api.db, user.userId);
    expect(Object.values(after).every((count) => count === 0)).toBe(true);
    expect(Object.keys(after).sort()).toEqual(
      findUserOwnedTables()
        .map(({ name }) => name)
        .sort(),
    );
    expect(await countUserRows(rig.api.db, bystander.userId)).toEqual(before);
  });
});
