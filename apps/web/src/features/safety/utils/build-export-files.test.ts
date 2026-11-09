import { toLogsCsv } from '@stamina/app-core';
import type { UserExport } from '@stamina/contracts';
import { describe, expect, it } from 'vitest';
import { EXPORT_CSV_FILE, EXPORT_JSON_FILE } from '../config.ts';
import { screeningSubmission, setupSafety, grantBothConsents } from '../testing/setup-safety.ts';
import { buildExportFiles } from './build-export-files.ts';

async function userExport(): Promise<UserExport> {
  const { services } = await setupSafety();
  await grantBothConsents(services);
  await services.api.saveScreening(screeningSubmission());
  return services.api.exportData();
}

describe('buildExportFiles', () => {
  it('gives the whole export as JSON and the Logs as CSV, in that order', async () => {
    const data = await userExport();

    const [json, csv, ...rest] = buildExportFiles(data);

    expect(rest).toEqual([]);
    expect(json).toMatchObject(EXPORT_JSON_FILE);
    expect(JSON.parse(json!.content)).toEqual(data);
    expect(csv).toMatchObject(EXPORT_CSV_FILE);
    expect(csv!.content).toBe(toLogsCsv(data));
  });
});
