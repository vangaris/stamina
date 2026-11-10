import { describe, expect, it } from 'vitest';
import { InvitesMessageKey } from '../enums/invites-message-key.ts';
import { buildInviteShare } from './build-invite-share.ts';

describe('buildInviteShare', () => {
  it('carries the code in the text and the origin as the link', () => {
    const translate = (key: string, named?: Record<string, unknown>) =>
      key === InvitesMessageKey.ShareText ? `Join me: ${String(named?.code)}` : 'Stamina invite';

    expect(buildInviteShare(translate, 'ABCDEFGH23', 'https://stamina.test')).toEqual({
      title: 'Stamina invite',
      text: 'Join me: ABCDEFGH23',
      url: 'https://stamina.test',
    });
  });
});
