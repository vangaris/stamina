import { AppErrorCode } from '@stamina/app-core';
import { AdviceUnavailableReason } from '@stamina/contracts';
import { RoutePath } from '../../enums/route-path.ts';
import { AdviceMessageKey } from './enums/advice-message-key.ts';

/** Where a person whose session has ended goes. */
export const ROUTE_WHEN_SIGNED_OUT = RoutePath.Start;

/** What each reason for no answer says. */
export const MESSAGE_FOR_REASON: Record<AdviceUnavailableReason, AdviceMessageKey> = {
  [AdviceUnavailableReason.NotAvailable]: AdviceMessageKey.NotAvailable,
  [AdviceUnavailableReason.Capped]: AdviceMessageKey.Capped,
  [AdviceUnavailableReason.Failed]: AdviceMessageKey.Failed,
};

/** What a failed request says, by error code; anything else is `Failed`. */
export const ADVICE_ERROR_KEYS: Partial<Record<AppErrorCode, AdviceMessageKey>> = {
  [AppErrorCode.Offline]: AdviceMessageKey.Offline,
};
