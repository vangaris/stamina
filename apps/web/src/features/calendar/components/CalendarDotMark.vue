<script setup lang="ts">
import type { SessionFocus } from '@stamina/domain';
import { SESSION_DOT_CLASSES } from '../config.ts';
import { CalendarDot } from '../enums/calendar-dot.ts';

defineProps<{
  dot: CalendarDot;
  /** The focus of the day's Session, for the Session dot's colour. */ focus?:
    SessionFocus | undefined;
}>();
</script>

<template>
  <!-- Decoration: the day's own label says what is on it. Shape differs as well as colour. -->
  <span
    aria-hidden="true"
    class="inline-block size-2"
    :class="{
      'rounded-full': dot === CalendarDot.Session,
      [(focus && SESSION_DOT_CLASSES[focus]) || 'bg-accent']: dot === CalendarDot.Session,
      'rounded-full border-2 border-accent': dot === CalendarDot.Activity,
      'rounded-sm bg-text': dot === CalendarDot.HardActivity,
      'rotate-45 rounded-sm border-2 border-text-muted': dot === CalendarDot.LowCheckin,
    }"
    :data-dot="dot"
  />
</template>
