import {
  HEALTH_WORDS,
  KEEP_WORDS,
  LIGHTER_WORDS,
  WEEKDAY_WORDS,
} from '../data/change-idea-words.ts';
import { AdaptationChangeKind } from '../enums/adaptation-change-kind.ts';
import { ChangeScope } from '../enums/change-scope.ts';
import { IdeaOutcome } from '../enums/idea-outcome.ts';
import type { Weekday } from '../enums/weekday.ts';
import type { ChangeOption, TypedIdeaResult } from '../types.ts';
import { hasIdeaWords } from './has-idea-words.ts';
import { normalizeIdeaText } from './normalize-idea-text.ts';
import { weekdayOf } from './weekday-of.ts';

/**
 * What a typed idea means, deterministically (no AI), in English or Greek. Pain, injury or illness
 * wording wins over everything (`Safe`). Otherwise exactly one intent must be clear: keep the plan
 * (`Keep`), a lighter day (the first `Day` Option), or a named weekday (the move to that day, when
 * it is offered). Several intents, none, or a wish the Options do not offer is `PickOne`. The
 * result only names an Option; the person still confirms it, and the text is never stored or sent on.
 */
export function matchTypedIdea(text: string, options: readonly ChangeOption[]): TypedIdeaResult {
  const words = normalizeIdeaText(text);
  if (hasIdeaWords(words, HEALTH_WORDS)) return { outcome: IdeaOutcome.Safe };

  const named = (Object.keys(WEEKDAY_WORDS) as Weekday[]).filter((day) =>
    WEEKDAY_WORDS[day].some((word) => words.includes(word)),
  );
  const intents = [
    hasIdeaWords(words, KEEP_WORDS) ? 'keep' : null,
    hasIdeaWords(words, LIGHTER_WORDS) ? 'lighter' : null,
    named.length > 0 ? 'day' : null,
  ].filter((intent) => intent !== null);
  if (intents.length !== 1 || named.length > 1) return { outcome: IdeaOutcome.PickOne };

  switch (intents[0]) {
    case 'keep':
      return { outcome: IdeaOutcome.Keep };
    case 'lighter': {
      const lighter = options.find(({ scope }) => scope === ChangeScope.Day);
      return lighter ? { outcome: IdeaOutcome.Option, optionId: lighter.id } : pickOne();
    }
    default: {
      const move = options.find(
        ({ change }) =>
          change.kind === AdaptationChangeKind.MoveSession && weekdayOf(change.to) === named[0],
      );
      return move ? { outcome: IdeaOutcome.Option, optionId: move.id } : pickOne();
    }
  }
}

const pickOne = (): TypedIdeaResult => ({ outcome: IdeaOutcome.PickOne });
