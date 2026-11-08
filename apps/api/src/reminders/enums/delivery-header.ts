/** Request headers of the push and email calls (lower case, as `fetch` normalises them). */
export enum DeliveryHeader {
  Authorization = 'authorization',
  ContentEncoding = 'content-encoding',
  ContentType = 'content-type',
  Accept = 'accept',
  /** How long, in seconds, the push service keeps a message for an offline device (RFC 8030). */
  Ttl = 'ttl',
  Urgency = 'urgency',
  /** Brevo's API key header. */
  ApiKey = 'api-key',
}
