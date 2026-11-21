import { describe, expect, it } from 'vitest';
import { detectHealthWording } from './detect-health-wording.ts';

describe('detectHealthWording', () => {
  it.each([
    'my knee hurts',
    'I have a sharp pain in my back',
    'Pulled a muscle, maybe an injury',
    'I feel dizzy and sick',
    'got the flu',
    'Έχω πόνο στο γόνατο',
    'τραυματίστηκα χθες',
    'έχω πυρετό',
    'ΖΑΛΙΖΟΜΑΙ',
  ])('flags %s', (text) => {
    expect(detectHealthWording(text)).toBe(true);
  });

  it.each([
    'move it to Friday',
    'make today lighter',
    'keep it as planned',
    'κάν’ το πιο ελαφρύ',
    'μετακίνησέ το την Παρασκευή',
    '',
  ])('leaves %s alone', (text) => {
    expect(detectHealthWording(text)).toBe(false);
  });
});
