import { AppError, AppErrorCode } from '@stamina/app-core';
import { describe, expect, it } from 'vitest';
import { RoutePath } from '../../../enums/route-path.ts';
import { InvitesMessageKey } from '../enums/invites-message-key.ts';
import { InvitesStatus } from '../enums/invites-status.ts';
import { setupInvites } from '../testing/setup-invites.ts';

const CODES = [
  { code: 'ABCDEFGH23', redeemed: false },
  { code: 'JKMNPQRS45', redeemed: true },
  { code: 'TUVWXYZ678', redeemed: false },
];

describe('loading', () => {
  it('lists the codes and which are used', async () => {
    const { flow, state } = setupInvites();
    state.answer = { eligible: true, invites: CODES };

    await flow.load();

    expect(flow.status.value).toBe(InvitesStatus.Ready);
    expect(flow.invites.value).toEqual(CODES);
  });

  it('says there are no codes yet for someone who is not active', async () => {
    const { flow } = setupInvites();

    await flow.load();

    expect(flow.status.value).toBe(InvitesStatus.NotYet);
    expect(flow.invites.value).toEqual([]);
  });

  it('fails when the invites cannot be read, and a retry can succeed', async () => {
    const { flow, state, onNavigate } = setupInvites();
    state.error = new AppError(AppErrorCode.Offline);
    await flow.load();
    expect(flow.status.value).toBe(InvitesStatus.Failed);
    expect(onNavigate).not.toHaveBeenCalled();

    state.error = undefined;
    state.answer = { eligible: true, invites: CODES };
    await flow.load();

    expect(flow.status.value).toBe(InvitesStatus.Ready);
  });

  it('shows the not-yet page, without a failure, when the health-data consent was withdrawn', async () => {
    const { flow, state, onNavigate } = setupInvites();
    state.error = new AppError(AppErrorCode.ConsentRequired);

    await flow.load();

    expect(flow.status.value).toBe(InvitesStatus.NotYet);
    expect(flow.invites.value).toEqual([]);
    expect(onNavigate).not.toHaveBeenCalled();
  });

  it('sends the person to sign in when the session ended', async () => {
    const { flow, state, onNavigate } = setupInvites();
    state.error = new AppError(AppErrorCode.Unauthorized);

    await flow.load();

    expect(onNavigate).toHaveBeenCalledWith(RoutePath.Start);
  });
});

describe('copying and sharing', () => {
  it('copies a code to the clipboard and remembers which', async () => {
    const { flow, copy } = setupInvites();

    await flow.copy('ABCDEFGH23');

    expect(copy).toHaveBeenCalledWith('ABCDEFGH23');
    expect(flow.copiedCode.value).toBe('ABCDEFGH23');
    expect(flow.messageKey.value).toBe(InvitesMessageKey.Copied);
  });

  it('says so when the clipboard refuses or is missing', async () => {
    const refusing = setupInvites({
      copy: async () => {
        throw new Error('denied');
      },
    });
    await refusing.flow.copy('ABCDEFGH23');
    expect(refusing.flow.copiedCode.value).toBeUndefined();
    expect(refusing.flow.messageKey.value).toBe(InvitesMessageKey.CopyFailed);

    const missing = setupInvites({});
    await missing.flow.copy('ABCDEFGH23');
    expect(missing.flow.messageKey.value).toBe(InvitesMessageKey.CopyFailed);
  });

  it('opens the share sheet when the phone has one, and does not fail when it is closed', async () => {
    const { flow, share } = setupInvites();
    expect(flow.canShare.value).toBe(true);

    await flow.share('ABCDEFGH23');
    expect(share).toHaveBeenCalledWith({
      title: InvitesMessageKey.ShareTitle,
      text: `${InvitesMessageKey.ShareText} ABCDEFGH23`,
      url: 'https://stamina.test',
    });

    const closed = setupInvites({
      share: async () => {
        throw new DOMException('closed', 'AbortError');
      },
    });
    await expect(closed.flow.share('ABCDEFGH23')).resolves.toBeUndefined();
  });

  it('does not offer sharing without a share sheet', () => {
    const { flow } = setupInvites({ copy: async () => undefined });

    expect(flow.canShare.value).toBe(false);
  });
});
