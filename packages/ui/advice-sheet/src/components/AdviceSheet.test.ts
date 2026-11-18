import { expectNoA11yViolations } from '@stamina/ui-test';
import { installDialogPolyfill } from './dialog-polyfill.test-helper.ts';
import { enableAutoUnmount, mount } from '@vue/test-utils';
import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import { AdviceSheetStatus } from '../enums/advice-sheet-status.ts';
import AdviceSheet from './AdviceSheet.vue';

beforeAll(installDialogPolyfill);
enableAutoUnmount(afterEach);

const QUESTIONS = [
  { id: 'why-meal', label: 'Why this meal?' },
  { id: 'swap-meal', label: 'What can I swap?' },
];

function mountSheet(props: Record<string, unknown> = {}) {
  return mount(AdviceSheet, {
    attachTo: document.body,
    props: {
      open: true,
      title: 'Ask for advice',
      closeLabel: 'Close',
      aboutLabel: 'About',
      topic: 'Lunch · chicken and rice',
      questions: QUESTIONS,
      questionsLabel: 'Ask one of these',
      status: AdviceSheetStatus.Idle,
      loadingText: 'Thinking…',
      unavailableText: 'Advice is not available right now.',
      askAnotherLabel: 'Ask another',
      ...props,
    },
  });
}

describe('AdviceSheet', () => {
  it('shows the selection first, then one button per ready-made question', () => {
    const w = mountSheet();

    expect(w.get('dialog').attributes('aria-labelledby')).toBeDefined();
    expect(w.get('[data-testid="advice-topic"]').text().replace(/\s+/g, ' ')).toBe(
      'About Lunch · chicken and rice',
    );
    const list = w.get('[aria-label="Ask one of these"]');
    expect(list.findAll('button').map((button) => button.text())).toEqual([
      'Why this meal?',
      'What can I swap?',
    ]);
  });

  it('says which question was picked, by its id', async () => {
    const w = mountSheet();

    await w.get('[data-testid="advice-question-swap-meal"]').trigger('click');

    expect(w.emitted('ask')).toEqual([['swap-meal']]);
  });

  it('shows the question and a status while the answer is on its way, with no questions to pick', () => {
    const w = mountSheet({ status: AdviceSheetStatus.Loading, asked: 'Why this meal?' });

    expect(w.get('[data-testid="advice-asked"]').text()).toBe('Why this meal?');
    expect(w.get('[role="status"]').text()).toBe('Thinking…');
    expect(w.find('[data-testid="advice-questions"]').exists()).toBe(false);
    expect(w.find('[data-testid="advice-ask-another"]').exists()).toBe(false);
  });

  it('shows the answer in a polite live region and offers another question', async () => {
    const w = mountSheet({
      status: AdviceSheetStatus.Answered,
      asked: 'Why this meal?',
      answer: 'It gives you steady energy for training.',
    });

    expect(w.get('[aria-live="polite"]').text()).toBe('It gives you steady energy for training.');
    await w.get('[data-testid="advice-ask-another"]').trigger('click');
    expect(w.emitted('ask-another')).toHaveLength(1);
  });

  it('says plainly when there is no answer, and still offers another question', () => {
    const w = mountSheet({ status: AdviceSheetStatus.Unavailable, asked: 'Why this meal?' });

    expect(w.get('[data-testid="advice-unavailable"]').text()).toBe(
      'Advice is not available right now.',
    );
    expect(w.find('[data-testid="advice-ask-another"]').exists()).toBe(true);
  });

  it('closes with its model like a sheet', async () => {
    const w = mountSheet();

    await w.get('button[aria-label="Close"]').trigger('click');

    expect(w.emitted('update:open')?.at(-1)).toEqual([false]);
  });

  it.each([
    AdviceSheetStatus.Idle,
    AdviceSheetStatus.Loading,
    AdviceSheetStatus.Answered,
    AdviceSheetStatus.Unavailable,
  ])('has no accessibility violations when %s', async (status) => {
    const w = mountSheet({ status, asked: 'Why this meal?', answer: 'A short answer.' });
    await expectNoA11yViolations(w.element);
  });
});
