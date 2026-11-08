import {
  HttpMethod,
  ReminderSubpath,
  reminderPath,
  reminderStateSchema,
  type PushSubscriptionJson,
  type ReminderSettings,
  type ReminderState,
} from '@stamina/contracts';
import { eq } from 'drizzle-orm';
import { reminder } from '../../src/db/schema.ts';
import type { FixtureUser, TestApi } from './safety-fixtures.ts';

/** Reminder settings as the app would save them: on, 09:00 in Athens, an address for the email. */
export const reminderSettingsOf = (
  overrides: Partial<ReminderSettings> = {},
): ReminderSettings => ({
  enabled: true,
  time: '09:00',
  timeZone: 'Europe/Athens',
  email: 'person@example.com',
  ...overrides,
});

/** A push subscription as a browser reports it. The keys only have to look like keys: the channel is fake. */
export const pushSubscriptionOf = (
  overrides: Partial<PushSubscriptionJson> = {},
): PushSubscriptionJson => ({
  endpoint: `https://fcm.googleapis.com/send/${crypto.randomUUID()}`,
  keys: {
    p256dh:
      'BNcRdreALRFXTkOOUHK1EtK2wtaz5Ry4YfYCA_0QTpQtUbVlUls0VJXg7A8u-Ts1XbjhazAkj7I99e8QcYP7DkM',
    auth: 'tBHItJI5svbpez7KI4CCXg',
  },
  ...overrides,
});

/** Calls a reminders route; the raw response, for tests that look at the status or the error. */
export function callReminders(
  user: FixtureUser,
  method: HttpMethod,
  subpath?: ReminderSubpath,
  body?: unknown,
  withToken = true,
) {
  return user.call(method, reminderPath(subpath), body, withToken);
}

async function stateOf(response: Response): Promise<ReminderState> {
  if (response.status !== 200) throw new Error(`reminders call failed: ${response.status}`);
  return reminderStateSchema.parse(await response.json());
}

/** `GET /reminders`. */
export async function getReminders(user: FixtureUser) {
  return stateOf(await callReminders(user, HttpMethod.Get));
}

/** `PUT /reminders`. */
export async function saveReminders(user: FixtureUser, settings: ReminderSettings) {
  return stateOf(await callReminders(user, HttpMethod.Put, undefined, settings));
}

/** `PUT /reminders/push-subscription`. */
export async function saveSubscription(user: FixtureUser, subscription: PushSubscriptionJson) {
  return stateOf(
    await callReminders(user, HttpMethod.Put, ReminderSubpath.PushSubscription, subscription),
  );
}

/** `DELETE /reminders/push-subscription`. */
export async function removeSubscription(user: FixtureUser) {
  return stateOf(await callReminders(user, HttpMethod.Delete, ReminderSubpath.PushSubscription));
}

/** The user's stored reminder row, read as the table owner, or `undefined`. */
export async function reminderRowOf(api: TestApi, user: FixtureUser) {
  const [row] = await api.db.select().from(reminder).where(eq(reminder.userId, user.userId));
  return row;
}
