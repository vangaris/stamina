import { expectNoA11yViolations } from '@stamina/ui-test';
import { mount } from '@vue/test-utils';
import { describe, expect, it } from 'vitest';
import { ICON_PATHS } from '../config.ts';
import { IconName } from '../enums/icon-name.ts';
import Icon from './Icon.vue';

describe('Icon', () => {
  it.each(Object.values(IconName))('draws %s from its own strokes', (name) => {
    const w = mount(Icon, { props: { name } });

    expect(w.get('svg').attributes('data-icon')).toBe(name);
    expect(w.findAll('path').map((path) => path.attributes('d'))).toEqual([...ICON_PATHS[name]]);
  });

  it('is an outline drawn in the current colour with round ends', () => {
    const svg = mount(Icon, { props: { name: IconName.Today } }).get('svg');

    expect(svg.attributes('fill')).toBe('none');
    expect(svg.attributes('stroke')).toBe('currentColor');
    expect(svg.attributes('stroke-width')).toBe('2');
    expect(svg.attributes('stroke-linecap')).toBe('round');
    expect(svg.attributes('stroke-linejoin')).toBe('round');
    expect(svg.attributes('viewBox')).toBe('0 0 24 24');
  });

  it('is decoration: hidden from assistive technology and out of the focus order', () => {
    const svg = mount(Icon, { props: { name: IconName.Close } }).get('svg');

    expect(svg.attributes('aria-hidden')).toBe('true');
    expect(svg.attributes('focusable')).toBe('false');
  });

  it('lets the parent add classes to the svg', () => {
    const w = mount(Icon, { props: { name: IconName.Close }, attrs: { class: 'text-accent' } });
    expect(w.get('svg').classes()).toEqual(expect.arrayContaining(['size-6', 'text-accent']));
  });

  it('takes the size class from the caller instead of the default', () => {
    const svg = mount(Icon, { props: { name: IconName.Close, size: 'size-4' } }).get('svg');

    expect(svg.classes()).toContain('size-4');
    expect(svg.classes()).not.toContain('size-6');
  });

  it('has an icon for every name and no icon with nothing to draw', () => {
    expect(Object.keys(ICON_PATHS).sort()).toEqual(Object.values(IconName).sort());
    for (const paths of Object.values(ICON_PATHS)) expect(paths.length).toBeGreaterThan(0);
  });

  it('has no accessibility violations', async () => {
    const w = mount(Icon, { props: { name: IconName.Advice }, attachTo: document.body });
    await expectNoA11yViolations(w.element);
  });
});
