import { AppError, AppErrorCode, cancelEvent } from '@stamina/app-core';
import { ref } from 'vue';
import { useMediator } from '../../../mediator.ts';
import { ROUTE_WHEN_SIGNED_OUT } from '../config.ts';
import { EventMessageKey } from '../enums/event-message-key.ts';
import type { UseCancelEventOptions } from '../types.ts';

/**
 * Takes an Event off the calendar. With no signal the request waits on the device and is sent
 * later; cancelling twice is harmless. The Calendar reads again afterwards.
 */
export function useCancelEvent(options: UseCancelEventOptions) {
  const mediator = options.mediator ?? useMediator();
  const messageKey = ref<EventMessageKey | undefined>();
  const busyId = ref<string | undefined>();

  async function cancel(id: string) {
    if (busyId.value !== undefined) return;
    busyId.value = id;
    messageKey.value = undefined;
    try {
      await mediator.send(cancelEvent(id));
      options.onChanged();
    } catch (error) {
      if (error instanceof AppError && error.code === AppErrorCode.Unauthorized) {
        options.onNavigate(ROUTE_WHEN_SIGNED_OUT);
        return;
      }
      messageKey.value = EventMessageKey.CancelFailed;
    } finally {
      busyId.value = undefined;
    }
  }

  return { messageKey, busyId, cancel };
}
