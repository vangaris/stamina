import { IconName } from '@stamina/ui-icon';
import { expectNoA11yViolations } from '@stamina/ui-test';
import { mount } from '@vue/test-utils';
import { describe, expect, it } from 'vitest';
import BottomNav from './BottomNav.vue';

const items = [
  { id: 'today', label: 'Today', href: '/today' },
  { id: 'session', label: 'Session', href: '/session' },
  { id: 'meals', label: 'Meals', href: '/meals' },
];

const setup = (activeId = 'today') =>
  mount(BottomNav, { props: { items, activeId, label: 'Main' } });

describe('BottomNav', () => {
  it('is a labelled navigation landmark that marks only the active tab as the current page', () => {
    const wrapper = setup('session');
    expect(wrapper.get('nav').attributes('aria-label')).toBe('Main');
    const current = wrapper.findAll('a').filter((a) => a.attributes('aria-current') === 'page');
    expect(current.map((a) => a.text())).toEqual(['Session']);
  });

  it('emits the tab id instead of following the link', async () => {
    const wrapper = setup();
    const click = new MouseEvent('click', { bubbles: true, cancelable: true });
    wrapper.findAll('a')[2]!.element.dispatchEvent(click);
    expect(wrapper.emitted('select')).toEqual([['meals']]);
    expect(click.defaultPrevented).toBe(true);
  });

  it('draws an outline icon above the label of a tab that has one, and nothing for one that has not', () => {
    const wrapper = mount(BottomNav, {
      props: {
        items: [
          { id: 'today', label: 'Today', href: '/today', icon: IconName.Today },
          { id: 'meals', label: 'Meals', href: '/meals' },
        ],
        activeId: 'today',
        label: 'Main',
      },
    });

    const [first, second] = wrapper.findAll('a');
    expect(first!.get('svg').attributes('data-icon')).toBe(IconName.Today);
    expect(second!.find('svg').exists()).toBe(false);
  });

  it("keeps the label as the tab's name: the icon is hidden from assistive technology", () => {
    const wrapper = mount(BottomNav, {
      props: {
        items: [{ id: 'today', label: 'Today', href: '/today', icon: IconName.Today }],
        activeId: 'today',
        label: 'Main',
      },
    });

    expect(wrapper.get('a').get('svg').attributes('aria-hidden')).toBe('true');
    expect(wrapper.get('a').text()).toBe('Today');
  });

  it('has no axe violations', async () => {
    await expectNoA11yViolations(setup().element);
  });
});
