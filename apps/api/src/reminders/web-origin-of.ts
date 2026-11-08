import { HTTP_PROTOCOL } from './config.ts';

/**
 * The web app's origin, for the link in a reminder email: the first entry of the API's CORS origins
 * that is a plain http(s) origin (production has exactly one, the web app's). A wildcard entry
 * (`https://*.example.pages.dev`) names no single origin and is skipped. `undefined` when none fits.
 */
export function webOriginOf(corsOrigins: readonly string[]): string | undefined {
  for (const entry of corsOrigins) {
    if (entry.includes('*') || !URL.canParse(entry)) continue;
    const url = new URL(entry);
    if (HTTP_PROTOCOL.test(url.protocol)) return url.origin;
  }
  return undefined;
}
