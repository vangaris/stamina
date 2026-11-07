import type { AnotherTemplateInput, MealTemplate } from '../types.ts';

/**
 * The next template for a slot after the one shown, with no history kept: the candidates form one
 * cycle (the person's cooking effort first, when enough fit it, as `pickTemplate` decides; then the
 * rest, in list order) and the answer is the first one after the current in that cycle that no other
 * slot of the day shows, never the current one. Repeated taps therefore walk the whole cycle before
 * a dish comes back. With no current dish the cycle starts at the day's rotation position. With no
 * other candidate the answer is the current one.
 */
export function anotherTemplate(input: AnotherTemplateInput): MealTemplate | undefined {
  const preferred = input.candidates.filter((template) => template.effort === input.effort);
  const effortPool = preferred.length >= input.slotsOfKind ? preferred : input.candidates;
  const cycle = [
    ...effortPool,
    ...input.candidates.filter((template) => !effortPool.includes(template)),
  ];
  if (cycle.length === 0) return undefined;

  const currentIndex = cycle.findIndex((template) => template.id === input.current);
  const start =
    currentIndex >= 0
      ? currentIndex + 1
      : (((input.dayNumber + input.slotIndex) % cycle.length) + cycle.length) % cycle.length;
  const after = Array.from(
    { length: cycle.length },
    (_, step) => cycle[(start + step) % cycle.length]!,
  );
  const others = after.filter((template) => template.id !== input.current);
  return others.find((template) => !input.taken.has(template.id)) ?? others[0] ?? cycle[0];
}
