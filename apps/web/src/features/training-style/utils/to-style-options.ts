import { TrainingStyle } from '@stamina/domain';
import { NO_STYLE } from '../config.ts';

/**
 * The select's options: "no style" first, so a choice can be taken back (the select's own
 * placeholder cannot be picked again), then every training style, labelled by `label`.
 */
export function toStyleOptions(label: (style: TrainingStyle) => string, noneLabel: string) {
  return [
    { value: NO_STYLE, label: noneLabel },
    ...Object.values(TrainingStyle).map((style) => ({ value: style, label: label(style) })),
  ];
}
