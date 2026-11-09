import { describe, expect, it, vi } from 'vitest';
import { readInviteHost } from './read-invite-host.ts';

describe('readInviteHost', () => {
  it('offers the clipboard and the share sheet when the browser has them', async () => {
    const writeText = vi.fn(async () => undefined);
    const share = vi.fn(async () => undefined);

    const host = readInviteHost({ clipboard: { writeText }, share } as unknown as Navigator);
    await host.copy?.('ABC');
    await host.share?.({ title: 'T', text: 'X', url: 'https://stamina.test' });

    expect(writeText).toHaveBeenCalledWith('ABC');
    expect(share).toHaveBeenCalledWith({ title: 'T', text: 'X', url: 'https://stamina.test' });
  });

  it('offers neither when the browser has neither', () => {
    const host = readInviteHost({} as Navigator);

    expect(host.copy).toBeUndefined();
    expect(host.share).toBeUndefined();
  });
});
