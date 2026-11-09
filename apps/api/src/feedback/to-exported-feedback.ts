import type { ExportedFeedback } from '@stamina/contracts';
import type { feedback } from '../db/schema.ts';

/** A stored feedback row as the export's entry. */
export function toExportedFeedback(row: typeof feedback.$inferSelect): ExportedFeedback {
  return {
    id: row.id,
    kind: row.kind,
    message: row.message,
    wouldPay: row.wouldPay,
    nps: row.nps,
    createdAt: row.createdAt.toISOString(),
  };
}
