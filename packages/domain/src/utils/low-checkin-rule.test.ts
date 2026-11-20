import { describe, expect, it } from 'vitest';
import { AdaptationRule } from '../enums/adaptation-rule.ts';
import { lowCheckinRule } from './low-checkin-rule.ts';

const rule = (sleep: number, energy: number) => lowCheckinRule({ sleep, energy });

describe('lowCheckinRule', () => {
  it('is LowSleep when sleep is 2 or below', () => {
    expect(rule(2, 5)).toBe(AdaptationRule.LowSleep);
    expect(rule(1, 3)).toBe(AdaptationRule.LowSleep);
  });

  it('is LowEnergy when only energy is 2 or below', () => {
    expect(rule(5, 2)).toBe(AdaptationRule.LowEnergy);
    expect(rule(3, 1)).toBe(AdaptationRule.LowEnergy);
  });

  it('names sleep first when both are low', () => {
    expect(rule(1, 1)).toBe(AdaptationRule.LowSleep);
  });

  it('is none when both answers are 3 or more', () => {
    expect(rule(3, 3)).toBeNull();
    expect(rule(5, 5)).toBeNull();
  });
});
