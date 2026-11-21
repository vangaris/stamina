import { expectNoA11yViolations } from '@stamina/ui-test';
import { mount } from '@vue/test-utils';
import { describe, expect, it } from 'vitest';
import { TagTone } from '../enums/tag-tone.ts';
import Tag from './Tag.vue';

describe('Tag', () => {
  it('shows its label as text, so meaning never rests on colour', () => {
    const wrapper = mount(Tag, {
      props: { tone: TagTone.Upper },
      slots: { default: 'Upper body' },
    });

    expect(wrapper.text()).toBe('Upper body');
  });

  it('takes a different look for each tone', () => {
    const classes = Object.values(TagTone).map((tone) =>
      mount(Tag, { props: { tone }, slots: { default: 'x' } })
        .get('span')
        .classes()
        .join(' '),
    );

    expect(new Set(classes).size).toBe(Object.values(TagTone).length);
  });

  it('has no accessibility violations in any tone', async () => {
    for (const tone of Object.values(TagTone)) {
      await expectNoA11yViolations(
        mount(Tag, { props: { tone }, slots: { default: 'Lower body' } }).element,
      );
    }
  });
});
