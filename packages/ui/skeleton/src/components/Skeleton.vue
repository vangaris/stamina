<script setup lang="ts">
import { computed } from 'vue';
import type { SkeletonProps } from '../types.ts';
import { linesFor } from '../utils/lines-for.ts';

const props = defineProps<SkeletonProps>();

const widths = computed(() => linesFor(props.lines));
</script>

<template>
  <!-- The shapes are decoration; the label is what a screen reader hears while it loads. -->
  <div role="status" aria-busy="true" class="flex flex-col gap-3" data-testid="skeleton">
    <span class="sr-only">{{ label }}</span>
    <div aria-hidden="true" class="flex flex-col gap-3">
      <div
        v-for="(width, index) in widths"
        :key="index"
        class="h-4 rounded-md bg-surface-sunken motion-safe:animate-pulse"
        :class="width"
        data-testid="skeleton-line"
      />
    </div>
  </div>
</template>
