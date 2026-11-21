import type { ChangeOptionView } from '@stamina/contracts';
import { ChangeScope } from '@stamina/domain';

/**
 * The Options inside a scope. "Today only" holds the changes that keep the Session on its day;
 * "This week" holds those and the ones that move it, so the person can only narrow what they chose.
 */
export function optionsForScope(
  options: readonly ChangeOptionView[],
  scope: ChangeScope,
): ChangeOptionView[] {
  return options.filter((option) => scope === ChangeScope.Week || option.scope === scope);
}
