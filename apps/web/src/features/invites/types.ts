import type { Mediator } from '@stamina/app-core';
import type { IssuedInvite } from '@stamina/contracts';
import type { RoutePath } from '../../enums/route-path.ts';

/** What the share sheet of the phone is handed. */
export interface InviteShareData {
  title: string;
  text: string;
  /** Where to open Stamina. */
  url: string;
}

/** The parts of the browser the invite screen uses: the clipboard and the share sheet, either may be missing. */
export interface InviteHost {
  copy?: ((text: string) => Promise<void>) | undefined;
  share?: ((data: InviteShareData) => Promise<void>) | undefined;
}

export interface UseInvitesOptions {
  /** Called when the person must sign in again. */
  onNavigate: (path: RoutePath) => void;
  /** Defaults to the app mediator. */
  mediator?: Mediator;
  /** Defaults to the browser's clipboard and share sheet. */
  host?: InviteHost;
}

export interface InviteRowProps {
  invite: IssuedInvite;
  /** Whether this phone can open a share sheet. */
  canShare: boolean;
  /** This code was just copied. */
  copied: boolean;
}

export interface InviteRowEmits {
  copy: [];
  share: [];
}
