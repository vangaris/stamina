import { AppError, AppErrorCode, getInvites } from '@stamina/app-core';
import type { IssuedInvite } from '@stamina/contracts';
import { computed, ref } from 'vue';
import { useMediator } from '../../../mediator.ts';
import { ROUTE_WHEN_SIGNED_OUT } from '../config.ts';
import { InvitesMessageKey } from '../enums/invites-message-key.ts';
import { InvitesStatus } from '../enums/invites-status.ts';
import type { InviteShareData, UseInvitesOptions } from '../types.ts';
import { readInviteHost } from '../utils/read-invite-host.ts';

/**
 * The invite screen: the person's own codes and which are used (never by whom), read from the
 * server, which issues them on the first read once the person is active. Reading needs signal, so
 * a failed read says so and offers a retry. Copying and sharing a code only touch the phone's
 * clipboard and share sheet; nothing is sent anywhere. Codes are never logged.
 */
export function useInvites(options: UseInvitesOptions) {
  const { onNavigate } = options;
  const mediator = options.mediator ?? useMediator();
  const host = options.host ?? readInviteHost();

  const status = ref(InvitesStatus.Loading);
  const invites = ref<readonly IssuedInvite[]>([]);
  /** The code last copied, so its row can say so. */
  const copiedCode = ref<string | undefined>();
  const messageKey = ref<InvitesMessageKey | undefined>();
  const canShare = computed(() => host.share !== undefined);
  const canCopy = computed(() => host.copy !== undefined);

  async function load() {
    status.value = InvitesStatus.Loading;
    try {
      const answer = await mediator.send(getInvites());
      invites.value = answer.eligible ? answer.invites : [];
      status.value = answer.eligible ? InvitesStatus.Ready : InvitesStatus.NotYet;
    } catch (error) {
      status.value = InvitesStatus.Failed;
      if (error instanceof AppError && error.code === AppErrorCode.Unauthorized) {
        onNavigate(ROUTE_WHEN_SIGNED_OUT);
      }
    }
  }

  async function copy(code: string) {
    copiedCode.value = undefined;
    try {
      if (!host.copy) throw new Error('no clipboard');
      await host.copy(code);
      copiedCode.value = code;
      messageKey.value = InvitesMessageKey.Copied;
    } catch {
      messageKey.value = InvitesMessageKey.CopyFailed;
    }
  }

  /** Opens the phone's share sheet. Closing it without sharing is not an error. */
  async function share(data: InviteShareData) {
    try {
      await host.share?.(data);
    } catch {
      // The person closed the sheet, or this browser refused: nothing was shared and nothing is lost.
    }
  }

  return { status, invites, copiedCode, messageKey, canShare, canCopy, load, copy, share };
}
