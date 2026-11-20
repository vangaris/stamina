import { TrainingStyle } from '@stamina/domain';

/** The select's options: every training style, labelled by `label`. */
export function toStyleOptions(label: (style: TrainingStyle) => string) {
  return Object.values(TrainingStyle).map((style) => ({ value: style, label: label(style) }));
}
