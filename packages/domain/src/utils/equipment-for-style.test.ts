import { describe, expect, it } from 'vitest';
import { DEFAULT_EQUIPMENT, STYLE_EQUIPMENT } from '../config.ts';
import { Equipment } from '../enums/equipment.ts';
import { TrainingStyle } from '../enums/training-style.ts';
import { equipmentForStyle } from './equipment-for-style.ts';

describe('equipmentForStyle', () => {
  it('is the default kit without a style', () => {
    expect(equipmentForStyle(undefined)).toEqual(DEFAULT_EQUIPMENT);
  });

  it('adds the style kit on top of the default, without repeats', () => {
    for (const style of Object.values(TrainingStyle)) {
      const kit = equipmentForStyle(style);
      expect(new Set(kit).size).toBe(kit.length);
      expect(kit).toEqual(
        expect.arrayContaining([...DEFAULT_EQUIPMENT, ...STYLE_EQUIPMENT[style]]),
      );
    }
    expect(equipmentForStyle(TrainingStyle.Calisthenics)).toContain(Equipment.PullUpBar);
    expect(equipmentForStyle(TrainingStyle.Weightlifting)).toContain(Equipment.Barbell);
  });
});
