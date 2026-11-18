<script setup lang="ts">
import { Key } from '@stamina/a11y';
import { Icon, IconName } from '@stamina/ui-icon';
import { onMounted, useTemplateRef, watch } from 'vue';
import { PROGRAMMATIC_SCROLL_MS, REDUCED_MOTION_QUERY, SLIDE_WIDTH_PERCENT } from '../config.ts';
import type { CarouselProps } from '../types.ts';
import { clampIndex } from '../utils/clamp-index.ts';
import { indexFromScroll } from '../utils/index-from-scroll.ts';

const props = defineProps<CarouselProps>();

/** Index of the slide in view. */
const model = defineModel<number>({ default: 0 });

defineSlots<{ slide(props: { index: number }): unknown }>();

const track = useTemplateRef<HTMLElement>('track');
const slides = useTemplateRef<HTMLElement[]>('slides');

/** Distance between the starts of two neighbouring slides (0 before layout). */
function slideStep(): number {
  const [first, second] = slides.value ?? [];
  if (!first) return 0;
  return second ? second.offsetLeft - first.offsetLeft : first.offsetWidth;
}

/** The index the person's scroll last set: a change of `model` to it must not scroll again. */
let scrolledTo: number | undefined;
/** Until this time our own smooth scroll is running and its scroll events say nothing new. */
let programmaticUntil = 0;

function scrollTo(index: number, animate: boolean) {
  const element = track.value;
  const step = slideStep();
  if (!element || step <= 0 || typeof element.scrollTo !== 'function') return;
  const reduced = window.matchMedia?.(REDUCED_MOTION_QUERY).matches === true;
  const smooth = animate && !reduced;
  programmaticUntil = smooth ? Date.now() + PROGRAMMATIC_SCROLL_MS : 0;
  element.scrollTo({ left: index * step, behavior: smooth ? 'smooth' : 'auto' });
}

function go(index: number) {
  model.value = clampIndex(index, props.count);
}

function onScroll() {
  const element = track.value;
  if (!element || Date.now() < programmaticUntil) return;
  const index = indexFromScroll(element.scrollLeft, slideStep(), props.count);
  if (index === model.value) return;
  scrolledTo = index;
  model.value = index;
}

function onKeydown(event: KeyboardEvent) {
  // Keys typed inside a slide (a text field, a select) belong to that control, not to the carousel.
  if (event.target !== track.value) return;
  if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
  const target =
    event.key === Key.ArrowLeft
      ? model.value - 1
      : event.key === Key.ArrowRight
        ? model.value + 1
        : event.key === Key.Home
          ? 0
          : event.key === Key.End
            ? props.count - 1
            : undefined;
  if (target === undefined) return;
  event.preventDefault();
  go(target);
}

watch(model, (index) => {
  // The track is already there when the change came from the person's scroll. Matching on the
  // index (not a flag) means a parent that ignored that value cannot leave a stale skip armed.
  const fromScroll = index === scrolledTo;
  scrolledTo = undefined;
  if (fromScroll) return;
  scrollTo(index, true);
});
onMounted(() => scrollTo(model.value, false));
</script>

<template>
  <section
    role="region"
    aria-roledescription="carousel"
    :aria-label="label"
    class="flex w-full min-w-0 max-w-full flex-col gap-3"
    data-testid="carousel"
  >
    <div
      ref="track"
      tabindex="0"
      class="relative flex w-full min-w-0 snap-x snap-mandatory gap-3 overflow-x-auto rounded-lg focus-ring"
      style="scrollbar-width: none"
      @scroll.passive="onScroll"
      @keydown="onKeydown"
    >
      <div
        v-for="index in count"
        :key="index"
        ref="slides"
        role="group"
        aria-roledescription="slide"
        :aria-label="slideLabel(index - 1, count)"
        class="shrink-0 snap-center"
        :style="{ width: `${SLIDE_WIDTH_PERCENT}%` }"
      >
        <slot name="slide" :index="index - 1" />
      </div>
    </div>
    <div v-if="count > 1" class="flex items-center justify-between">
      <button
        type="button"
        class="min-h-tap min-w-tap cursor-pointer rounded-pill border border-border bg-surface text-text focus-ring disabled:cursor-not-allowed disabled:opacity-50"
        :aria-label="previousLabel"
        :disabled="model <= 0"
        @click="go(model - 1)"
      >
        <Icon :name="IconName.Previous" class="mx-auto" />
      </button>
      <div class="flex items-center">
        <button
          v-for="index in count"
          :key="index"
          type="button"
          class="flex min-h-tap min-w-tap cursor-pointer items-center justify-center focus-ring"
          :aria-label="slideLabel(index - 1, count)"
          :aria-current="index - 1 === model ? 'true' : undefined"
          @click="go(index - 1)"
        >
          <span
            aria-hidden="true"
            class="block h-2 rounded-pill transition-all"
            :class="index - 1 === model ? 'w-6 bg-accent' : 'w-2 bg-border-strong'"
          />
        </button>
      </div>
      <button
        type="button"
        class="min-h-tap min-w-tap cursor-pointer rounded-pill border border-border bg-surface text-text focus-ring disabled:cursor-not-allowed disabled:opacity-50"
        :aria-label="nextLabel"
        :disabled="model >= count - 1"
        @click="go(model + 1)"
      >
        <Icon :name="IconName.Next" class="mx-auto" />
      </button>
    </div>
  </section>
</template>
