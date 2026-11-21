import type { Equipment } from '../enums/equipment.ts';
import type { GenerateWeekInput } from '../types.ts';
import { generateWeek } from './generate-week.ts';

/**
 * The equipment the engine plans with: what the person said they have (`chosen`), unless that
 * would leave a Session unfillable (`generateWeek` returns `null`) or they said nothing, in which
 * case `fallback` (the default kit, plus what their training style usually means) is used. A thin
 * list of equipment never blocks a Program, like a dislike, and a safety exclusion still wins.
 * `input` is what the week is planned from; its own `equipment` is not read.
 */
export function equipmentWithFallback(
  input: Omit<GenerateWeekInput, 'equipment'>,
  chosen: readonly Equipment[],
  fallback: readonly Equipment[],
): readonly Equipment[] {
  if (chosen.length === 0) return fallback;
  return generateWeek({ ...input, equipment: chosen }) === null ? fallback : chosen;
}
