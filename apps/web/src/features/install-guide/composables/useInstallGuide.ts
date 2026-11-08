import { ROUTE_AFTER_INSTALL_GUIDE } from '../config.ts';
import type { UseInstallGuideOptions } from '../types.ts';
import { shouldShowInstallGuide } from '../utils/should-show-install-guide.ts';

/**
 * The one-screen Add to Home Screen guide. "Done" and "Skip" both go on to Today (the person
 * may or may not have followed the steps; either way the app carries on). A device that does not
 * need the guide (not iOS, or already installed), reached by an old link or a reload, leaves at
 * once instead of showing steps that make no sense there.
 */
export function useInstallGuide(options: UseInstallGuideOptions) {
  const { onNavigate } = options;

  function continueOn() {
    onNavigate(ROUTE_AFTER_INSTALL_GUIDE);
  }

  /** Leaves when the guide does not apply to this device. */
  function check() {
    if (!shouldShowInstallGuide(options.host ?? window)) continueOn();
  }

  return { check, done: continueOn, skip: continueOn };
}
