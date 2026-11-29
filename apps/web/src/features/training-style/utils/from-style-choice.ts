import { TrainingStyle } from '@stamina/domain';

/** The style a select value stands for; the empty "no style" value is `undefined`. */
export function fromStyleChoice(value: string): TrainingStyle | undefined {
  return Object.values(TrainingStyle).find((style) => style === value);
}
