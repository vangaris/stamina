import type { changeSet } from '../db/schema.ts';

export type ChangeSetRow = typeof changeSet.$inferSelect;
