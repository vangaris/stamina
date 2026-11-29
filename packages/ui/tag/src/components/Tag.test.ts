import { expectNoA11yViolations } from '@stamina/ui-test';
import { mount } from '@vue/test-utils';
import { describe, expect, it } from 'vitest';
import Tag from './Tag.vue';

describe('Tag', () => {
  it('shows its label as text, which is all that says what it is', () => {
    const wrapper = mount(Tag, { slots: { default: 'Upper body' } });

    expect(wrapper.text()).toBe('Upper body');
  });

  it('has no accessibility violations', async () => {
    await expectNoA11yViolations(mount(Tag, { slots: { default: 'Lower body' } }).element);
  });
});
