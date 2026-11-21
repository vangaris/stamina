import { describe, expect, it } from 'vitest';
import { DEFAULT_EQUIPMENT } from '../config.ts';
import { Equipment } from '../enums/equipment.ts';
import { PADEL_GENERATION, WEEK_START } from '../testing/adaptation-fixtures.ts';
import { equipmentWithFallback } from './equipment-with-fallback.ts';

const { equipment: _ignored, ...input } = {
  ...PADEL_GENERATION,
  weekInBlock: 1,
  startsOn: WEEK_START,
};
const FALLBACK = [...DEFAULT_EQUIPMENT, Equipment.Barbell];

describe('equipmentWithFallback', () => {
  it('uses the fallback when the person said nothing', () => {
    expect(equipmentWithFallback(input, [], FALLBACK)).toEqual(FALLBACK);
  });

  it('uses what the person has when the engine can still fill every Session', () => {
    const chosen = [Equipment.Dumbbell, Equipment.Bench];

    expect(equipmentWithFallback(input, chosen, FALLBACK)).toEqual(chosen);
  });

  it('falls back when the list is too thin to fill a Session, so it never blocks a Program', () => {
    const thin = input.library.filter(
      (exercise) => exercise.equipment.length > 0 && !exercise.equipment.includes(Equipment.Box),
    );

    expect(equipmentWithFallback({ ...input, library: thin }, [Equipment.Box], FALLBACK)).toEqual(
      FALLBACK,
    );
  });
});
