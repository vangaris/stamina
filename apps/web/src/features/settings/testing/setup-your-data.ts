import {
  grantBothConsents,
  screeningSubmission,
  setupSafety,
} from '../../safety/testing/setup-safety.ts';
import type { SetupYourDataOptions } from '../types.ts';

/** The real mediator over the in-memory services: signed in, onboarded, both consents given and cleared by an all-no Screening. */
export async function setupYourData({ signedIn = true, api }: SetupYourDataOptions = {}) {
  const { services, mediator } = await setupSafety({ signedIn, ...(api ? { api } : {}) });
  if (signedIn) {
    await grantBothConsents(services);
    await services.api.saveScreening(screeningSubmission());
  }
  return { services, mediator };
}
