import type { InviteHost } from '../types.ts';

/** The browser's clipboard and share sheet, each only when it exists here (neither on every browser, nor on an insecure page). */
export function readInviteHost(
  nav: Pick<Navigator, 'clipboard' | 'share'> = navigator,
): InviteHost {
  return {
    copy: nav.clipboard ? (text) => nav.clipboard.writeText(text) : undefined,
    share: typeof nav.share === 'function' ? (data) => nav.share(data) : undefined,
  };
}
