import { vi } from 'vitest';
import { useFeedback } from '../composables/useFeedback.ts';
import { createMockMediator } from './create-mock-mediator.ts';

/** `useFeedback` over a mock mediator and ids that count up. */
export function setupFeedback() {
  const mock = createMockMediator();
  const onNavigate = vi.fn();
  let ids = 0;
  const newId = () => `10000000-0000-4000-8000-${String(++ids).padStart(12, '0')}`;
  const flow = useFeedback({ onNavigate, mediator: mock.mediator, newId });
  return { flow, ...mock, onNavigate };
}
