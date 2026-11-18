import { expectNoA11yViolations } from '@stamina/ui-test';
import { enableAutoUnmount, mount } from '@vue/test-utils';
import { afterEach, describe, expect, it } from 'vitest';
import Skeleton from './Skeleton.vue';

enableAutoUnmount(afterEach);

describe('Skeleton', () => {
  it('is a busy status that says what is loading, and hides the shapes from assistive technology', () => {
    const w = mount(Skeleton, { props: { label: 'Loading your meals' }, attachTo: document.body });

    const status = w.get('[role="status"]');
    expect(status.attributes('aria-busy')).toBe('true');
    expect(status.get('.sr-only').text()).toBe('Loading your meals');
    expect(status.find('[aria-hidden="true"]').exists()).toBe(true);
  });

  it('draws the lines asked for, and some by default', () => {
    expect(
      mount(Skeleton, { props: { label: 'x' } }).findAll('[data-testid="skeleton-line"]'),
    ).toHaveLength(3);
    expect(
      mount(Skeleton, { props: { label: 'x', lines: 5 } }).findAll('[data-testid="skeleton-line"]'),
    ).toHaveLength(5);
  });

  it('pulses only for people who have not asked for less motion', () => {
    const w = mount(Skeleton, { props: { label: 'x' } });
    expect(w.get('[data-testid="skeleton-line"]').classes()).toContain('motion-safe:animate-pulse');
  });

  it('has no accessibility violations', async () => {
    const w = mount(Skeleton, { props: { label: 'Loading' }, attachTo: document.body });
    await expectNoA11yViolations(w.element);
  });
});
