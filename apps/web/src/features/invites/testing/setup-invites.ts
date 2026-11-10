import { vi } from 'vitest';
import { useInvites } from '../composables/useInvites.ts';
import type { InviteHost } from '../types.ts';
import { createMockMediator } from './create-mock-mediator.ts';

/** `useInvites` over a mock mediator and a phone whose clipboard and share sheet are spies (unless told otherwise). */
export function setupInvites(host?: InviteHost) {
  const mock = createMockMediator();
  const onNavigate = vi.fn();
  const copy = vi.fn<(text: string) => Promise<void>>(async () => undefined);
  const share = vi.fn(async () => undefined);
  const flow = useInvites({
    onNavigate,
    mediator: mock.mediator,
    host: host ?? { copy, share },
    translate: (key, named) => (named ? `${key} ${String(named.code)}` : key),
    origin: 'https://stamina.test',
  });
  return { flow, ...mock, onNavigate, copy, share };
}
