<script setup lang="ts">
import { Carousel } from '@stamina/ui-carousel';
import { ref } from 'vue';

const sessions = [
  { day: 'Mon', focus: 'Lower body', minutes: 45, done: true },
  { day: 'Wed', focus: 'Upper body', minutes: 45, done: false },
  { day: 'Fri', focus: 'Recovery', minutes: 30, done: false },
  { day: 'Σάβ', focus: 'Δύναμη και κινητικότητα για το μπιτς βόλεϊ', minutes: 60, done: false },
];
const index = ref(0);
</script>

<template>
  <Carousel
    v-model="index"
    :count="sessions.length"
    label="This week"
    previous-label="Previous"
    next-label="Next"
    :slide-label="(position, total) => `${position + 1} of ${total}`"
  >
    <template #slide="{ index: position }">
      <article class="flex h-full flex-col gap-1 rounded-lg border border-border bg-surface p-4">
        <h4 class="text-base font-semibold text-text">{{ sessions[position]?.day }}</h4>
        <!-- Screen-reader-only text is absolutely positioned: it must not widen the page. -->
        <span class="sr-only">{{ sessions[position]?.focus }}</span>
        <p class="text-sm text-text-muted">
          {{ sessions[position]?.focus }} · {{ sessions[position]?.minutes }} min (example)
        </p>
      </article>
    </template>
  </Carousel>
</template>
