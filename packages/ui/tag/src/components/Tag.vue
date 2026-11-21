<script setup lang="ts">
import { TAG_TONE_CLASSES } from '../config.ts';
import type { TagProps } from '../types.ts';

defineProps<TagProps>();
</script>

<template>
  <span
    class="inline-flex items-center rounded-pill border px-3 text-sm font-medium"
    :class="TAG_TONE_CLASSES[tone]"
    :data-tone="tone"
  >
    <slot />
  </span>
</template>
