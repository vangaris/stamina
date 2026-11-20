import { describe, expect, it } from 'vitest';
import { AdaptationRule } from '../enums/adaptation-rule.ts';
import { isAdaptationSupported } from './is-adaptation-supported.ts';

const LATEST = [{ id: 'c2' }, { id: 'c3' }];

describe('isAdaptationSupported', () => {
  it('stands while its Check-in is still the latest of its day', () => {
    expect(isAdaptationSupported(AdaptationRule.PoorCheckin, 'c2', LATEST)).toBe(true);
    expect(isAdaptationSupported(AdaptationRule.SoreArea, 'c3', LATEST)).toBe(true);
    expect(isAdaptationSupported(AdaptationRule.LowSleep, 'c2', LATEST)).toBe(true);
    expect(isAdaptationSupported(AdaptationRule.LowEnergy, 'c3', LATEST)).toBe(true);
  });

  it('no longer stands once a Correction replaced its Check-in', () => {
    expect(isAdaptationSupported(AdaptationRule.PoorCheckin, 'c1', LATEST)).toBe(false);
    expect(isAdaptationSupported(AdaptationRule.SoreArea, 'c1', LATEST)).toBe(false);
    expect(isAdaptationSupported(AdaptationRule.LowSleep, 'c1', LATEST)).toBe(false);
    expect(isAdaptationSupported(AdaptationRule.LowEnergy, 'c1', LATEST)).toBe(false);
  });

  it('never depends on Check-ins for the other rules', () => {
    for (const rule of [
      AdaptationRule.UnplannedActivity,
      AdaptationRule.DeloadLoad,
      AdaptationRule.RepeatWeek,
      AdaptationRule.RestartBlock,
    ]) {
      expect(isAdaptationSupported(rule, 'anything', [])).toBe(true);
    }
  });
});
