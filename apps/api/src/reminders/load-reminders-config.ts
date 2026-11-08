import { z } from 'zod';
import { DEFAULT_SENDER_NAME, VAPID_SUBJECT_PATTERN } from './config.ts';
import { ReminderSetting } from './enums/reminder-setting.ts';
import { isVapidPrivateKey } from './is-vapid-private-key.ts';
import { isVapidPublicKey } from './is-vapid-public-key.ts';
import type { RemindersConfig } from './types.ts';

/** An unset variable and an empty one mean the same: not set. */
const optionalText = z.preprocess(
  (value) => (typeof value === 'string' && value.trim() === '' ? undefined : value),
  z.string().trim().optional(),
);

const PUSH_SETTINGS = [
  ReminderSetting.VapidPublicKey,
  ReminderSetting.VapidPrivateKey,
  ReminderSetting.VapidSubject,
] as const;
const EMAIL_SETTINGS = [ReminderSetting.BrevoApiKey, ReminderSetting.SenderEmail] as const;

const remindersEnvSchema = z
  .object({
    [ReminderSetting.VapidPublicKey]: optionalText,
    [ReminderSetting.VapidPrivateKey]: optionalText,
    [ReminderSetting.VapidSubject]: optionalText,
    [ReminderSetting.BrevoApiKey]: optionalText,
    [ReminderSetting.SenderEmail]: optionalText,
    [ReminderSetting.SenderName]: optionalText,
  })
  .superRefine((env, ctx) => {
    const flag = (setting: ReminderSetting, message: string) =>
      ctx.addIssue({ code: 'custom', path: [setting], message });

    if (PUSH_SETTINGS.some((setting) => env[setting])) {
      for (const setting of PUSH_SETTINGS) {
        if (!env[setting]) flag(setting, 'required when another VAPID setting is set');
      }
      const publicKey = env[ReminderSetting.VapidPublicKey];
      if (publicKey && !isVapidPublicKey(publicKey)) {
        flag(ReminderSetting.VapidPublicKey, 'must be a base64url uncompressed P-256 point');
      }
      const privateKey = env[ReminderSetting.VapidPrivateKey];
      if (privateKey && !isVapidPrivateKey(privateKey)) {
        flag(ReminderSetting.VapidPrivateKey, 'must be a base64url 32-byte P-256 private key');
      }
      const subject = env[ReminderSetting.VapidSubject];
      if (subject && !VAPID_SUBJECT_PATTERN.test(subject)) {
        flag(ReminderSetting.VapidSubject, 'must be a mailto: address or an https: URL');
      }
    }

    if (EMAIL_SETTINGS.some((setting) => env[setting])) {
      for (const setting of EMAIL_SETTINGS) {
        if (!env[setting]) flag(setting, 'required when another email setting is set');
      }
      const senderEmail = env[ReminderSetting.SenderEmail];
      if (senderEmail && !z.email().safeParse(senderEmail).success) {
        flag(ReminderSetting.SenderEmail, 'must be an email address');
      }
    }
  });

/**
 * Reads the reminder settings from an environment: the push channel (`VAPID_PUBLIC_KEY`,
 * `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT`) and the email channel (`BREVO_API_KEY`, `SENDER_EMAIL`,
 * optional `SENDER_NAME`). A channel with none of its settings is unavailable (`undefined` when
 * both are). Throws a `ZodError` naming the settings (never their values) when a channel has only
 * some of its settings or a value is malformed.
 */
export function loadRemindersConfig(
  env: Record<string, string | undefined>,
): RemindersConfig | undefined {
  const parsed = remindersEnvSchema.parse(env);
  const publicKey = parsed[ReminderSetting.VapidPublicKey];
  const apiKey = parsed[ReminderSetting.BrevoApiKey];
  const push = publicKey
    ? {
        publicKey,
        privateKey: parsed[ReminderSetting.VapidPrivateKey]!,
        subject: parsed[ReminderSetting.VapidSubject]!,
      }
    : undefined;
  const email = apiKey
    ? {
        apiKey,
        senderEmail: parsed[ReminderSetting.SenderEmail]!,
        senderName: parsed[ReminderSetting.SenderName] ?? DEFAULT_SENDER_NAME,
      }
    : undefined;
  if (push === undefined && email === undefined) return undefined;
  return { ...(push ? { push } : {}), ...(email ? { email } : {}) };
}
