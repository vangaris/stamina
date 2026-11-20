<script setup lang="ts">
import { CalendarDot } from '../enums/calendar-dot.ts';

defineProps<{ dot: CalendarDot }>();
</script>

<template>
  <!-- Decoration: the day's own label says what is on it. Shape differs as well as colour. -->
  <span
    aria-hidden="true"
    class="inline-block size-2"
    :class="{
      'rounded-full bg-accent': dot === CalendarDot.Session,
      'rounded-full border-2 border-accent': dot === CalendarDot.Activity,
      'rounded-sm bg-text': dot === CalendarDot.HardActivity,
      'rotate-45 rounded-sm border-2 border-text-muted': dot === CalendarDot.LowCheckin,
    }"
    :data-dot="dot"
  />
</template>
