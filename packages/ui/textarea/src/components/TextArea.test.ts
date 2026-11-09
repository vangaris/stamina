import { expectNoA11yViolations } from '@stamina/ui-test';
import { mount } from '@vue/test-utils';
import { describe, expect, it } from 'vitest';
import { defineComponent, h } from 'vue';
import TextArea from './TextArea.vue';

function mountArea(options: Parameters<typeof mount<typeof TextArea>>[1]) {
  return mount(TextArea, { attachTo: document.body, ...options });
}

/** The accessible description: the text of every element `aria-describedby` points at. */
function description(box: HTMLTextAreaElement): string {
  return (box.getAttribute('aria-describedby') ?? '')
    .split(' ')
    .filter(Boolean)
    .map((id) => document.getElementById(id)?.textContent?.trim() ?? '')
    .join(' | ');
}

describe('TextArea', () => {
  it('is named by its visible label', () => {
    const wrapper = mountArea({ props: { label: 'Your note' } });
    const box = wrapper.get('textarea').element;
    expect(wrapper.get('label').attributes('for')).toBe(box.id);
    expect(box.labels?.[0]?.textContent).toBe('Your note');
    wrapper.unmount();
  });

  it('gives two boxes on one page different ids so each label points at its own box', () => {
    const both = mount(
      defineComponent({
        render: () => h('div', [h(TextArea, { label: 'A' }), h(TextArea, { label: 'B' })]),
      }),
      { attachTo: document.body },
    );
    const [a, b] = both.findAll('textarea');
    expect(a?.element.id).not.toBe(b?.element.id);
    expect(a?.element.labels?.[0]?.textContent).toBe('A');
    expect(b?.element.labels?.[0]?.textContent).toBe('B');
    both.unmount();
  });

  describe('v-model', () => {
    it('emits the text as the user types', async () => {
      const wrapper = mountArea({ props: { label: 'Note' } });
      await wrapper.get('textarea').setValue('Add a rest timer.');
      expect(wrapper.emitted('update:modelValue')).toEqual([['Add a rest timer.']]);
      wrapper.unmount();
    });

    it('shows the value given by the parent and follows later changes', async () => {
      const wrapper = mountArea({ props: { label: 'Note', modelValue: 'First' } });
      expect(wrapper.get('textarea').element.value).toBe('First');
      await wrapper.setProps({ modelValue: 'Second' });
      expect(wrapper.get('textarea').element.value).toBe('Second');
      wrapper.unmount();
    });

    it('works without a parent binding', async () => {
      const wrapper = mountArea({ props: { label: 'Note' } });
      await wrapper.get('textarea').setValue('Typed');
      expect(wrapper.get('textarea').element.value).toBe('Typed');
      wrapper.unmount();
    });
  });

  describe('hint', () => {
    it('describes the box by its hint', () => {
      const wrapper = mountArea({ props: { label: 'Note', hint: 'Up to 2000 characters' } });
      expect(description(wrapper.get('textarea').element)).toBe('Up to 2000 characters');
      wrapper.unmount();
    });

    it('has no description without a hint', () => {
      const wrapper = mountArea({ props: { label: 'Note' } });
      expect(wrapper.get('textarea').attributes('aria-describedby')).toBeUndefined();
      wrapper.unmount();
    });
  });

  describe('limits and state', () => {
    it('passes the lines and the longest text to the box', () => {
      const wrapper = mountArea({ props: { label: 'Note', rows: 5, maxlength: 2000 } });
      expect(wrapper.get('textarea').attributes()).toMatchObject({ rows: '5', maxlength: '2000' });
      wrapper.unmount();
    });

    it('has a few lines and no limit unless told', () => {
      const wrapper = mountArea({ props: { label: 'Note' } });
      expect(wrapper.get('textarea').attributes('rows')).toBe('3');
      expect(wrapper.get('textarea').attributes('maxlength')).toBeUndefined();
      wrapper.unmount();
    });

    it('is enabled by default and disabled on request', async () => {
      const wrapper = mountArea({ props: { label: 'Note' } });
      expect(wrapper.get('textarea').element.disabled).toBe(false);
      await wrapper.setProps({ disabled: true });
      expect(wrapper.get('textarea').element.disabled).toBe(true);
      wrapper.unmount();
    });
  });

  describe('accessibility (axe)', () => {
    it.each([
      ['default', { label: 'Note' }],
      ['with hint', { label: 'Note', hint: 'Up to 2000 characters', maxlength: 2000, rows: 5 }],
      ['disabled', { label: 'Note', disabled: true }],
    ] as const)('has no violations (%s)', async (_name, props) => {
      const wrapper = mountArea({ props: { ...props } });
      await expectNoA11yViolations(wrapper.element);
      wrapper.unmount();
    });
  });
});
