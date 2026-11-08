/** The JWT header and claim names of a VAPID token (RFC 8292, with RFC 7519). */
export enum VapidTokenField {
  Type = 'typ',
  Algorithm = 'alg',
  Audience = 'aud',
  Expiry = 'exp',
  Subject = 'sub',
}
