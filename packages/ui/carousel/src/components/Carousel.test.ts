import { expectNoA11yViolations } from '@stamina/ui-test';
import { mount, type VueWrapper } from '@vue/test-utils';
import { afterEach, describe, expect, it } from 'vitest';
import Carousel from './Carousel.vue';

let wrapper: VueWrapper | undefined;
afterEach(() => wrapper?.unmount());

function mountCarousel(count = 3, modelValue = 0) {
  const w = mount(Carousel, {
    attachTo: document.body,
    props: {
      count,
      label: 'This week',
      previousLabel: 'Previous',
      nextLabel: 'Next',
      slideLabel: (index: number, total: number) => `${index + 1} of ${total}`,
      modelValue,
      'onUpdate:modelValue': (value: number) => w.setProps({ modelValue: value }),
    },
    slots: { slide: '<template #slide="{ index }"><p>Session {{ index }}</p></template>' },
  });
  wrapper = w;
  return w;
}

const current = (w: VueWrapper) => w.get('[aria-current="true"]').attributes('aria-label');

describe('Carousel', () => {
  it('draws a previous and a next icon on the arrow buttons', () => {
    const w = mountCarousel();
    const arrows = w.findAll('button[aria-label="Previous"], button[aria-label="Next"]');

    expect(arrows.map((button) => button.get('svg').attributes('data-icon'))).toEqual([
      'previous',
      'next',
    ]);
  });

  it('is a labelled carousel region with one named slide per index', () => {
    const w = mountCarousel();
    const region = w.get('[role="region"]');
    expect(region.attributes('aria-roledescription')).toBe('carousel');
    expect(region.attributes('aria-label')).toBe('This week');
    const slides = w.findAll('[aria-roledescription="slide"]');
    expect(slides.map((slide) => slide.attributes('aria-label'))).toEqual([
      '1 of 3',
      '2 of 3',
      '3 of 3',
    ]);
    expect(slides[1]?.text()).toBe('Session 1');
  });

  it('moves with the next and previous buttons and stops at the ends', async () => {
    const w = mountCarousel();
    expect(w.get('[aria-label="Previous"]').attributes('disabled')).toBeDefined();
    await w.get('[aria-label="Next"]').trigger('click');
    expect(current(w)).toBe('2 of 3');
    await w.get('[aria-label="Next"]').trigger('click');
    expect(w.get('[aria-label="Next"]').attributes('disabled')).toBeDefined();
    await w.get('[aria-label="Previous"]').trigger('click');
    expect(current(w)).toBe('2 of 3');
  });

  it('jumps to a slide from its dot', async () => {
    const w = mountCarousel();
    await w.findAll('button[aria-label="3 of 3"]')[0]?.trigger('click');
    expect(current(w)).toBe('3 of 3');
    expect(w.emitted('update:modelValue')?.at(-1)).toEqual([2]);
  });

  it('answers the arrow, Home and End keys and ignores a modified key', async () => {
    const w = mountCarousel(4, 1);
    const track = w.get('[tabindex="0"]');
    await track.trigger('keydown', { key: 'ArrowRight' });
    expect(current(w)).toBe('3 of 4');
    await track.trigger('keydown', { key: 'End' });
    expect(current(w)).toBe('4 of 4');
    await track.trigger('keydown', { key: 'ArrowRight' });
    expect(current(w)).toBe('4 of 4');
    await track.trigger('keydown', { key: 'Home' });
    expect(current(w)).toBe('1 of 4');
    await track.trigger('keydown', { key: 'ArrowRight', ctrlKey: true });
    expect(current(w)).toBe('1 of 4');
  });

  it('leaves keys typed inside a slide to the control that has focus', async () => {
    const w = mountCarousel(3, 0);
    await w.get('[aria-roledescription="slide"] p').trigger('keydown', { key: 'ArrowRight' });
    expect(current(w)).toBe('1 of 3');
  });

  it('has no controls for a single slide', () => {
    const w = mountCarousel(1);
    expect(w.find('[aria-label="Next"]').exists()).toBe(false);
    expect(w.findAll('[aria-roledescription="slide"]')).toHaveLength(1);
  });

  it('has no accessibility violations', async () => {
    const w = mountCarousel();
    await expectNoA11yViolations(w.element);
  });
});

describe('Carousel scrolling', () => {
  it('follows the person’s scroll without scrolling back, and scrolls when the index is set', async () => {
    const w = mountCarousel(3, 0);
    const track = w.get('[tabindex="0"]').element as HTMLElement;
    const calls: unknown[] = [];
    track.scrollTo = ((options: unknown) => {
      calls.push(options);
    }) as typeof track.scrollTo;
    const slides = w.findAll('[aria-roledescription="slide"]');
    slides.forEach((slide, index) => {
      Object.defineProperty(slide.element, 'offsetLeft', { value: index * 300 });
    });

    track.scrollLeft = 310;
    await w.get('[tabindex="0"]').trigger('scroll');
    expect(current(w)).toBe('2 of 3');
    expect(calls).toEqual([]);

    await w.get('[aria-label="Next"]').trigger('click');
    expect(calls).toHaveLength(1);
  });
});
