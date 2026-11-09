import { vi } from 'vitest';
import { useWeek4Prompt } from '../composables/useWeek4Prompt.ts';
import { createMockMediator } from './create-mock-mediator.ts';

/** `useWeek4Prompt` over a mock mediator and ids that count up. */
export function setupWeek4Prompt() {
  const mock = createMockMediator();
  const onNavigate = vi.fn();
  let ids = 0;
  const newId = () => `10000000-0000-4000-8000-${String(++ids).padStart(12, '0')}`;
  const flow = useWeek4Prompt({ onNavigate, mediator: mock.mediator, newId });
  return { flow, ...mock, onNavigate };
}
