import type { ChangeOptionView } from '@stamina/contracts';
import { ChangeScope } from '@stamina/domain';
import { optionsForScope } from './options-for-scope.ts';

/** The scopes worth asking about, narrowest first: "This week" only when it adds an Option beyond "Today only". */
export function scopesOffered(options: readonly ChangeOptionView[]): ChangeScope[] {
  const day = optionsForScope(options, ChangeScope.Day).length;
  const week = optionsForScope(options, ChangeScope.Week).length;
  return [...(day > 0 ? [ChangeScope.Day] : []), ...(week > day ? [ChangeScope.Week] : [])];
}
