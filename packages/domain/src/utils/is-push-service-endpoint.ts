import {
  HTTPS_PROTOCOL,
  IP_LITERAL,
  PUSH_SERVICE_HOST_SUFFIXES,
  PUSH_SERVICE_PORT,
} from '../config.ts';

/**
 * Whether `url` is an endpoint on a known push service: https, no user name or password, the
 * default port, a host name (never an IP address) that is one of `PUSH_SERVICE_HOST_SUFFIXES` or a
 * subdomain of one. The server posts to a stored endpoint, so anything else is refused.
 */
export function isPushServiceEndpoint(url: string): boolean {
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return false;
  }
  if (parsed.protocol !== HTTPS_PROTOCOL) return false;
  if (parsed.username !== '' || parsed.password !== '') return false;
  if (parsed.port !== '' && parsed.port !== PUSH_SERVICE_PORT) return false;
  const host = parsed.hostname;
  if (IP_LITERAL.test(host)) return false;
  return PUSH_SERVICE_HOST_SUFFIXES.some(
    (suffix) => host === suffix || host.endsWith(`.${suffix}`),
  );
}
