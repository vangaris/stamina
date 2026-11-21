import { AppError, AppErrorCode, getChangeOptions, interpretIdea } from '@stamina/app-core';
import type { ChangeOptionView } from '@stamina/contracts';
import { ChangeScope, IdeaOutcome } from '@stamina/domain';
import { computed, ref, shallowRef } from 'vue';
import { useMediator } from '../../../mediator.ts';
import { IDEA_ERROR_NOTICES, ROUTE_WHEN_SIGNED_OUT } from '../config.ts';
import { ChangeFlowStatus } from '../enums/change-flow-status.ts';
import { IdeaNotice } from '../enums/idea-notice.ts';
import type { UseChangeFlowOptions } from '../types.ts';
import { optionsForScope } from '../utils/options-for-scope.ts';
import { scopesOffered } from '../utils/scopes-offered.ts';

/**
 * The Change flow for one suggestion: the question of how far the change should reach, the
 * Options the rules offer inside that scope, and a typed idea that is mapped to an Option the
 * person still confirms. Nothing changes in the plan here: the person's confirmation is handed to
 * the caller, which accepts the Option through the usual path. A typed idea goes to the server to
 * be read and is forgotten: it is never kept on the device, logged or sent to the AI.
 */
export function useChangeFlow(options: UseChangeFlowOptions) {
  const mediator = options.mediator ?? useMediator();

  const status = ref(ChangeFlowStatus.Loading);
  const all = shallowRef<readonly ChangeOptionView[]>([]);
  const scope = ref<ChangeScope | undefined>();
  const selectedId = ref<string | undefined>();
  const text = ref('');
  const notice = ref<IdeaNotice | undefined>();
  const reading = ref(false);

  const scopes = computed(() => scopesOffered(all.value));
  const visible = computed(() =>
    scope.value === undefined ? [] : optionsForScope(all.value, scope.value),
  );
  const selected = computed(() => visible.value.find(({ id }) => id === selectedId.value));

  function signedOut(error: unknown): boolean {
    if (!(error instanceof AppError) || error.code !== AppErrorCode.Unauthorized) return false;
    options.onNavigate(ROUTE_WHEN_SIGNED_OUT);
    return true;
  }

  function reset() {
    scope.value = undefined;
    selectedId.value = undefined;
    text.value = '';
    notice.value = undefined;
  }

  async function load() {
    const id = options.adaptationId();
    if (id === undefined) return;
    reset();
    status.value = ChangeFlowStatus.Loading;
    try {
      all.value = (await mediator.send(getChangeOptions(id))).options;
      // The first question is always the scope, even when only one is on offer.
      status.value =
        scopesOffered(all.value).length === 0 ? ChangeFlowStatus.NoOptions : ChangeFlowStatus.Ready;
    } catch (error) {
      if (signedOut(error)) return;
      status.value = ChangeFlowStatus.Failed;
    }
  }

  function chooseScope(next: ChangeScope) {
    scope.value = next;
    notice.value = undefined;
    if (!visible.value.some(({ id }) => id === selectedId.value)) selectedId.value = undefined;
  }

  function select(id: string) {
    notice.value = undefined;
    selectedId.value = id;
  }

  /**
   * Reads the typed idea. An Option it means is selected (the scope widens to hold it); anything
   * else sets a notice. Returns the outcome so the sheet can keep the plan when asked to.
   */
  async function submitIdea(): Promise<IdeaOutcome | undefined> {
    const id = options.adaptationId();
    const idea = text.value.trim();
    if (id === undefined || idea === '' || reading.value) return undefined;
    reading.value = true;
    notice.value = undefined;
    try {
      const result = await mediator.send(interpretIdea(id, idea));
      switch (result.outcome) {
        case IdeaOutcome.Option: {
          const option = all.value.find(({ id: optionId }) => optionId === result.optionId);
          if (option === undefined) {
            notice.value = IdeaNotice.PickOne;
            break;
          }
          // "This week" holds every Option; "Today only" is enough for one that keeps the day.
          if (option.scope === ChangeScope.Week) scope.value = ChangeScope.Week;
          else scope.value ??= ChangeScope.Day;
          selectedId.value = option.id;
          text.value = '';
          break;
        }
        case IdeaOutcome.PickOne:
          notice.value = IdeaNotice.PickOne;
          break;
        case IdeaOutcome.Safe:
          notice.value = IdeaNotice.Safe;
          break;
        case IdeaOutcome.Keep:
          break;
      }
      return result.outcome;
    } catch (error) {
      if (signedOut(error)) return undefined;
      notice.value =
        error instanceof AppError
          ? (IDEA_ERROR_NOTICES[error.code] ?? IdeaNotice.Failed)
          : IdeaNotice.Failed;
      return undefined;
    } finally {
      reading.value = false;
    }
  }

  return {
    status,
    scopes,
    scope,
    visible,
    selectedId,
    selected,
    text,
    notice,
    reading,
    load,
    chooseScope,
    select,
    submitIdea,
  };
}
