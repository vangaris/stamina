import {
  RequestType,
  type Mediator,
  type Request,
  type SavePushSubscriptionRequest,
  type SaveRemindersRequest,
} from '@stamina/app-core';
import type { PushSubscriptionJson, ReminderSettings, ReminderState } from '@stamina/contracts';

export const VAPID_PUBLIC_KEY =
  'BEl62iUYgUivxIkv69yViEuiBIa-Ib9-SkvMeAtA3LFgDzkrxZJjSgSnfckjBJuBkr3qBUYIHBQFLXYp5Nksh8U';

export function makeSettings(overrides: Partial<ReminderSettings> = {}): ReminderSettings {
  return {
    enabled: true,
    time: '07:30',
    timeZone: 'Europe/Athens',
    email: 'ada@example.com',
    ...overrides,
  };
}

/** A mediator that answers the reminder requests from what the test sets, and records what was sent. */
export function createMockMediator() {
  const state = {
    /** What the server holds. */
    reminder: null as ReminderSettings | null,
    pushSubscribed: false,
    vapidPublicKey: VAPID_PUBLIC_KEY as string | null,
    /** The address the person signed in with. */
    accountEmail: 'ada@example.com' as string | null,
    /** Requests to reject, by type. */
    errors: new Map<RequestType, Error>(),
  };
  const requests: Request[] = [];
  const saved: ReminderSettings[] = [];
  const subscriptions: PushSubscriptionJson[] = [];

  const readState = (): ReminderState => ({
    reminder: state.reminder,
    pushSubscribed: state.pushSubscribed,
    vapidPublicKey: state.vapidPublicKey,
  });

  async function answer(request: Request): Promise<unknown> {
    const error = state.errors.get(request.type as RequestType);
    if (error) throw error;
    switch (request.type) {
      case RequestType.GetReminders:
        return readState();
      case RequestType.GetAccountEmail:
        return state.accountEmail;
      case RequestType.SaveReminders: {
        const { settings } = request as SaveRemindersRequest;
        saved.push(settings);
        state.reminder = settings;
        return readState();
      }
      case RequestType.SavePushSubscription: {
        const { subscription } = request as SavePushSubscriptionRequest;
        subscriptions.push(subscription);
        state.pushSubscribed = true;
        return readState();
      }
      case RequestType.RemovePushSubscription:
        state.pushSubscribed = false;
        return readState();
      default:
        throw new Error(`unexpected request ${request.type}`);
    }
  }

  const mediator = {
    send: async (request: Request) => {
      requests.push(request);
      return answer(request);
    },
  } as Mediator;

  return { mediator, state, requests, saved, subscriptions };
}
