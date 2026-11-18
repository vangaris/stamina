<script setup lang="ts">
import { computed } from 'vue';
import { ICON_PATHS, ICON_STROKE_WIDTH, ICON_VIEW_BOX } from '../config.ts';
import type { IconProps } from '../types.ts';

const props = defineProps<IconProps>();

const paths = computed(() => ICON_PATHS[props.name]);
</script>

<template>
  <!-- Decoration only: hidden from assistive technology; the control around it is named. -->
  <svg
    aria-hidden="true"
    focusable="false"
    :viewBox="ICON_VIEW_BOX"
    fill="none"
    stroke="currentColor"
    :stroke-width="ICON_STROKE_WIDTH"
    stroke-linecap="round"
    stroke-linejoin="round"
    class="size-6 shrink-0"
    :data-icon="name"
  >
    <path v-for="d in paths" :key="d" :d="d" />
  </svg>
</template>
