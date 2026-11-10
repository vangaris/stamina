import type { PickSpec } from '@stamina/domain';
import { Locale } from '@stamina/i18n';
import { PROMPT_DATA_MARKER } from './config.ts';
import type { SessionPicksContext } from './types.ts';

const REASON_INSTRUCTION: Record<Locale, string> = {
  [Locale.En]: '- Give each pick a reason of at most one short sentence, in English.',
  [Locale.El]:
    '- Give each pick a reason of at most one short sentence, written in Greek (ελληνικά) as `locale` says: informal second person singular («εσύ», never «εσείς»), sentence case, natural modern Greek with monotonic accents. Never give medical, diagnostic, supplement or dose advice.',
};

/**
 * The prompt for filling one Session's slots. It carries the slot spec (slot, how many), each
 * slot's candidate ids, the ids already used this week, the Goal, the equipment and the sport,
 * and nothing else. It is data plus fixed instructions, so there is nowhere for a name, an age or
 * a health detail to go. The `locale` (en or el) says which language the reasons are written in.
 * Changing the text means changing `SESSION_PICKS_PROMPT_VERSION`.
 */
export function buildPicksPrompt(spec: PickSpec, context: SessionPicksContext): string {
  const data = {
    locale: context.locale,
    goal: context.goal,
    equipment: context.equipment,
    sport: context.sport,
    sportKeyMovements: context.sportMovements,
    slots: spec.slots.map(({ slot, count, candidateIds }) => ({
      slot,
      count,
      candidates: candidateIds,
    })),
    recentExerciseIds: spec.recentIds,
  };
  const instructions = [
    'You choose the exercises for one strength training Session.',
    "For every slot, choose exactly `count` exercise ids from that slot's `candidates`.",
    'Rules:',
    "- Use only ids listed in the slot's `candidates`. Never invent an id.",
    '- Never choose the same id twice in the Session, even if it is a candidate of two slots.',
    '- Prefer ids that are not in `recentExerciseIds`, so the week has variety.',
    '- Prefer exercises that support the goal and the sport and its key movements.',
    REASON_INSTRUCTION[context.locale],
    'Answer with JSON only: {"picks":[{"slot":"<slot>","exerciseId":"<id>","reason":"<reason>"}]}.',
  ];
  return instructions.join('\n') + PROMPT_DATA_MARKER + JSON.stringify(data);
}
