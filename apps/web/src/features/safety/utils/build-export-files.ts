import { toLogsCsv } from '@stamina/app-core';
import type { UserExport } from '@stamina/contracts';
import { EXPORT_CSV_FILE, EXPORT_JSON_FILE, EXPORT_JSON_INDENT } from '../config.ts';
import type { ExportFile } from '../types.ts';

/** The files a person takes away: all their data as JSON, then their Logs as a CSV. */
export function buildExportFiles(userExport: UserExport): ExportFile[] {
  return [
    { ...EXPORT_JSON_FILE, content: JSON.stringify(userExport, null, EXPORT_JSON_INDENT) },
    { ...EXPORT_CSV_FILE, content: toLogsCsv(userExport) },
  ];
}
