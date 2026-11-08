import { isPushServiceEndpoint } from '@stamina/domain';
import { fromBase64Url } from '../crypto/index.ts';
import {
  PUSH_CONTENT_ENCODING,
  PUSH_CONTENT_TYPE,
  MAX_REDIRECT_STATUS,
  MIN_REDIRECT_STATUS,
  PUSH_GONE_STATUSES,
  PUSH_REQUEST_TIMEOUT_MS,
  PUSH_TTL_SECONDS,
  PUSH_URGENCY,
} from './config.ts';
import { createVapidAuthorization } from './create-vapid-authorization.ts';
import { DeliveryHeader } from './enums/delivery-header.ts';
import { PushOutcome } from './enums/push-outcome.ts';
import { encryptPushPayload } from './encrypt-push-payload.ts';
import { importVapidSigningKey } from './import-vapid-signing-key.ts';
import type { PushSender, WebCryptoKey, WebPushSenderOptions } from './types.ts';
import { utf8Bytes } from './utf8-bytes.ts';

/** What the push service's status means for the subscription. A redirect is a failure: it is never followed. */
function outcomeOf(status: number): PushOutcome {
  if (status >= MIN_REDIRECT_STATUS && status < MAX_REDIRECT_STATUS) return PushOutcome.Failed;
  if (status >= 200 && status < 300) return PushOutcome.Sent;
  return PUSH_GONE_STATUSES.includes(status) ? PushOutcome.Gone : PushOutcome.Failed;
}

/**
 * Web Push over `fetch` and Web Crypto only (no `web-push` package, no Node crypto), so it runs in
 * a Cloudflare Worker as it is. Each message is encrypted for the one device (RFC 8291) and posted
 * to its endpoint (only on a known push service host, never followed through a redirect) with a VAPID `Authorization` (RFC 8292). Free: the push services (Apple, Google,
 * Mozilla) charge nothing. `send` never throws: any local or network failure is `Failed`, and
 * neither the endpoint, the keys nor the message reach an error or a log.
 */
export function createWebPushSender({
  publicKey,
  privateKey,
  subject,
  fetch = globalThis.fetch,
  now = () => new Date(),
}: WebPushSenderOptions): PushSender {
  let signingKey: Promise<WebCryptoKey> | undefined;
  const signing = () => (signingKey ??= importVapidSigningKey(publicKey, privateKey));

  return {
    available: true,
    async send(target, message) {
      try {
        if (!isPushServiceEndpoint(target.endpoint)) return PushOutcome.Failed;
        const userAgentPublicKey = fromBase64Url(target.p256dh);
        const authSecret = fromBase64Url(target.auth);
        if (userAgentPublicKey === undefined || authSecret === undefined) return PushOutcome.Failed;
        const body = await encryptPushPayload({
          payload: utf8Bytes(JSON.stringify(message)),
          userAgentPublicKey,
          authSecret,
        });
        const authorization = await createVapidAuthorization({
          audience: new URL(target.endpoint).origin,
          subject,
          publicKey,
          signingKey: await signing(),
          now: now(),
        });
        const response = await fetch(target.endpoint, {
          method: 'POST',
          redirect: 'manual',
          headers: {
            [DeliveryHeader.Authorization]: authorization,
            [DeliveryHeader.ContentEncoding]: PUSH_CONTENT_ENCODING,
            [DeliveryHeader.ContentType]: PUSH_CONTENT_TYPE,
            [DeliveryHeader.Ttl]: String(PUSH_TTL_SECONDS),
            [DeliveryHeader.Urgency]: PUSH_URGENCY,
          },
          body,
          signal: AbortSignal.timeout(PUSH_REQUEST_TIMEOUT_MS),
        });
        await response.body?.cancel();
        return outcomeOf(response.status);
      } catch {
        return PushOutcome.Failed;
      }
    },
  };
}
