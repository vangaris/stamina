import type { UserExport } from '@stamina/contracts';
import { describe, expect, it } from 'vitest';
import { grantBothConsents, screeningSubmission, setupSafety } from '../testing/setup-safety.ts';
import { buildExportFiles } from './build-export-files.ts';

async function userExport(): Promise<UserExport> {
  const { services } = await setupSafety();
  await grantBothConsents(services);
  await services.api.saveScreening(screeningSubmission());
  return services.api.exportData();
}

describe('buildExportFiles', () => {
  it('gives the JSON first, readable and complete, and the Logs CSV second', async () => {
    const data = await userExport();

    const [json, csv, ...rest] = buildExportFiles(data);

    expect(rest).toEqual([]);
    expect(json!.fileName).toMatch(/\.json$/);
    expect(csv!.fileName).toMatch(/\.csv$/);
    expect(JSON.parse(json!.content)).toEqual(data);
    expect(json!.content).toContain('\n  "profile"');
  });

  it('adds nothing the export does not hold: a person with no Logs gets a header-only CSV', async () => {
    const [, csv] = buildExportFiles(await userExport());

    expect(csv!.content.split('\r\n')).toHaveLength(1);
  });
});
