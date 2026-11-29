<script setup lang="ts">
import { CalendarDot } from '../enums/calendar-dot.ts';

defineProps<{ dot: CalendarDot }>();
</script>

<template>
  <!-- Decoration: the day's own label says what is on it. Each mark differs in shape or fill. -->
  <span
    aria-hidden="true"
    class="inline-block size-2"
    :class="{
      'bg-accent': dot === CalendarDot.Session,
      'border-2 border-text': dot === CalendarDot.Activity,
      'rotate-45 bg-text': dot === CalendarDot.HardActivity,
      'rotate-45 border-2 border-text-muted': dot === CalendarDot.LowCheckin,
    }"
    :data-dot="dot"
  />
</template>
