<script setup lang="ts">
import { computed } from 'vue';
import { CHIP_SELECTED_CLASSES, CHIP_SHAPE_CLASSES, CHIP_UNSELECTED_CLASSES } from '../config.ts';
import { AriaRole } from '@stamina/a11y';
import { ChipMode } from '../enums/chip-mode.ts';
import { ChipShape } from '../enums/chip-shape.ts';
import type { ChipProps } from '../types.ts';

const props = withDefaults(defineProps<ChipProps>(), {
  selected: false,
  mode: ChipMode.Toggle,
  disabled: false,
  shape: ChipShape.Pill,
});

const aria = computed(() =>
  props.mode === ChipMode.Toggle
    ? { 'aria-pressed': props.selected }
    : {
        role: props.mode === ChipMode.Radio ? AriaRole.Radio : AriaRole.Checkbox,
        'aria-checked': props.selected,
      },
);
</script>

<template>
  <button
    type="button"
    :disabled="disabled"
    v-bind="aria"
    class="inline-flex min-h-tap min-w-tap items-center gap-1 border-2 font-medium transition-colors focus-ring disabled:cursor-not-allowed disabled:opacity-50"
    :class="[CHIP_SHAPE_CLASSES[shape], selected ? CHIP_SELECTED_CLASSES : CHIP_UNSELECTED_CLASSES]"
  >
    <!-- Selection is not shown by colour alone. -->
    <svg
      v-if="selected"
      aria-hidden="true"
      viewBox="0 0 16 16"
      class="size-4 shrink-0"
      fill="none"
      stroke="currentColor"
      stroke-width="2"
      stroke-linecap="round"
      stroke-linejoin="round"
    >
      <path d="M3 8.5l3.5 3.5L13 4.5" />
    </svg>
    <slot />
  </button>
</template>
