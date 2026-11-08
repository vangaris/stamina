#!/usr/bin/env node
// Makes a new VAPID key pair for the daily Check-in reminder's Web Push (docs/reminders.md).
//
//   node scripts/ops/vapid-keys.mjs
//
// stdout is exactly two lines, ready to paste into a `.env` file or to read back one by one:
//
//   VAPID_PUBLIC_KEY=<base64url of the 65-byte uncompressed P-256 point: 0x04 || x || y>
//   VAPID_PRIVATE_KEY=<base64url of the 32-byte private scalar>
//
// This is the format the API reads (apps/api/src/reminders/load-reminders-config.ts) and the one
// `web-push generate-vapid-keys` prints. The public key is also what the browser subscribes with
// (`applicationServerKey`), so the API offers it on `GET /reminders`. Guidance goes to stderr. Nothing
// is written to disk and nothing is sent anywhere: the pair is made with Node's Web Crypto and printed.
//
// Keep the private key secret and keep a copy. A new pair later invalidates every stored push
// subscription (browsers subscribed with the old public key), so people would have to turn
// notifications on again.
const pair = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, [
  'sign',
  'verify',
]);
const { d } = await crypto.subtle.exportKey('jwk', pair.privateKey);
const point = Buffer.from(await crypto.subtle.exportKey('raw', pair.publicKey));

console.log(`VAPID_PUBLIC_KEY=${point.toString('base64url')}`);
console.log(`VAPID_PRIVATE_KEY=${d}`);

console.error(`Made a new VAPID key pair. Nothing was written to disk: copy the two lines above now.

Set all three on the production Worker, each with its own prompt (they are secrets, so a later
\`wrangler deploy\` never removes them; do not set them as dashboard variables, which it would):

  pnpm --filter @stamina/api exec wrangler secret put VAPID_PUBLIC_KEY  --name stamina-api
  pnpm --filter @stamina/api exec wrangler secret put VAPID_PRIVATE_KEY --name stamina-api
  pnpm --filter @stamina/api exec wrangler secret put VAPID_SUBJECT     --name stamina-api   (mailto:you@example.eu or an https:// URL)

See docs/reminders.md for the rest of the setup (Brevo, the cron trigger).`);
