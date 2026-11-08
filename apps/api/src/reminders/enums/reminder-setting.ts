/** The environment settings the reminder senders read; a bad group fails fast naming these. */
export enum ReminderSetting {
  /** Base64url of the 65-byte uncompressed VAPID public key; also what browsers subscribe with. */
  VapidPublicKey = 'VAPID_PUBLIC_KEY',
  /** Secret. Base64url of the 32-byte VAPID private key. */
  VapidPrivateKey = 'VAPID_PRIVATE_KEY',
  /** `mailto:` address or `https:` URL the push services can reach the operator at (RFC 8292). */
  VapidSubject = 'VAPID_SUBJECT',
  /** Secret. A Brevo API key (not an SMTP key). */
  BrevoApiKey = 'BREVO_API_KEY',
  /** The verified Brevo sender address. */
  SenderEmail = 'SENDER_EMAIL',
  /** Optional display name of the sender. */
  SenderName = 'SENDER_NAME',
}
