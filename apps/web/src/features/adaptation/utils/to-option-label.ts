import type { AdaptationChange } from '@stamina/contracts';
import type { Weekday } from '@stamina/domain';
import { toChangeMessage } from './to-change-message.ts';

/** The sentence for what an Option's change does, already translated (`t` is the i18n function). */
export function toOptionLabel(
  change: AdaptationChange,
  t: (key: string, params?: Record<string, string | number>) => string,
): string {
  const { key, params } = toChangeMessage(change, (weekday: Weekday) =>
    t(`onboarding.weekdays.${weekday}`),
  );
  return t(key, params);
}
