import { createProgram } from '@stamina/app-core';
import { ProgramRejection, RecordStatus } from '@stamina/contracts';
import { RoutePath } from '../../../enums/route-path.ts';
import { toRouteAfterReveal } from '../../install-guide/index.ts';
import { MESSAGE_FOR_REJECTION } from '../config.ts';
import { ProgramOutcomeKind } from '../enums/program-outcome-kind.ts';
import type { UseRevealOptions } from '../types.ts';
import { useProgramLoad } from './useProgramLoad.ts';

/**
 * The reveal: asks the server to create the Program (a repeat returns the stored one, so
 * reloading is safe) and shows its first week. A referral leaves for the Referred screen and a
 * pause for the paused screen; any other refusal is explained calmly, with a way on to Today.
 * "Continue" goes to Today, or first to the Add to Home Screen guide on an iPhone in a browser tab.
 */
export function useReveal(options: UseRevealOptions) {
  const loaded = useProgramLoad(options, async (mediator) => {
    const result = await mediator.send(createProgram());
    if (result.status === RecordStatus.Saved) {
      return { kind: ProgramOutcomeKind.Week, program: result.program };
    }
    if (result.reason === ProgramRejection.Referred) {
      return { kind: ProgramOutcomeKind.Leave, path: RoutePath.Referred };
    }
    if (result.reason === ProgramRejection.Paused) {
      return { kind: ProgramOutcomeKind.Leave, path: RoutePath.Paused };
    }
    return {
      kind: ProgramOutcomeKind.Unavailable,
      messageKey: MESSAGE_FOR_REJECTION[result.reason],
    };
  });

  function continueOn() {
    options.onNavigate(toRouteAfterReveal(options.device ?? window));
  }

  return { ...loaded, continueOn };
}
