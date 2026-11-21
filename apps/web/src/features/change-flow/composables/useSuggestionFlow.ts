import {
  AppError,
  AppErrorCode,
  acceptAdaptation,
  declineAdaptation,
  getAdaptations,
} from '@stamina/app-core';
import type { Adaptation } from '@stamina/contracts';
import { ref, shallowRef } from 'vue';
import { useMediator } from '../../../mediator.ts';
import { ROUTE_WHEN_SIGNED_OUT } from '../config.ts';
import type { UseSuggestionFlowOptions } from '../types.ts';

/**
 * Hosts the Change flow for one pending suggestion that another screen points at (an Event just
 * added, an answer from Advice): it reads the suggestion, opens the sheet, and carries out what
 * the person decides there: accept the Option they chose, or decline to keep the plan. `onChanged`
 * runs whenever the plan may have changed, so the screen reads it again.
 */
export function useSuggestionFlow(options: UseSuggestionFlowOptions) {
  const mediator = options.mediator ?? useMediator();

  const choosing = shallowRef<Adaptation | undefined>();
  const open = ref(false);

  function signedOut(error: unknown): boolean {
    if (!(error instanceof AppError) || error.code !== AppErrorCode.Unauthorized) return false;
    options.onNavigate(ROUTE_WHEN_SIGNED_OUT);
    return true;
  }

  /** Opens the flow for this suggestion when it is still pending; otherwise nothing happens. */
  async function openFor(suggestionId: string) {
    try {
      const found = (await mediator.send(getAdaptations())).find(({ id }) => id === suggestionId);
      if (found === undefined) return;
      choosing.value = found;
      open.value = true;
    } catch (error) {
      signedOut(error);
      // Suggestions are optional: the screen carries on without the flow.
    }
  }

  /** The person chose an Option: accept it, then read the plan again. */
  async function choose(optionId: string) {
    const adaptation = choosing.value;
    open.value = false;
    if (adaptation === undefined) return;
    try {
      await mediator.send(acceptAdaptation(adaptation, optionId));
    } catch (error) {
      signedOut(error);
    } finally {
      options.onChanged();
    }
  }

  /** The person kept the plan: the suggestion is declined. */
  async function keep() {
    const adaptation = choosing.value;
    open.value = false;
    if (adaptation === undefined) return;
    try {
      await mediator.send(declineAdaptation(adaptation.id));
    } catch (error) {
      signedOut(error);
    }
  }

  return { choosing, open, openFor, choose, keep };
}
