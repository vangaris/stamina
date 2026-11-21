<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { DAY_HEADING_FORMAT } from '../config.ts';
import type { DayCellProps } from '../types.ts';
import { formatCalendarDate } from '../utils/format-calendar-date.ts';
import { toCellDots } from '../utils/to-cell-dots.ts';
import CalendarDotMark from './CalendarDotMark.vue';

const props = defineProps<DayCellProps>();
defineEmits<{ open: [date: string] }>();

const { t } = useI18n();

const dots = computed(() => toCellDots(props.cell));
const dayNumber = computed(() => Number(props.cell.date.slice(-2)));
/** Says what is on the day in words, since the marks alone would leave colour as the only signal. */
const label = computed(() => {
  const heading = formatCalendarDate(props.cell.date, props.locale, DAY_HEADING_FORMAT);
  const what = dots.value.length
    ? dots.value.map((dot) => t(`calendar.dot.${dot}`)).join(', ')
    : t('calendar.dot.rest');
  return t('calendar.cell.label', { day: heading, what });
});
</script>

<template>
  <button
    type="button"
    class="flex min-h-tap flex-col items-center justify-center gap-1 rounded-md px-1 py-2 focus-ring"
    :class="[
      cell.date === today ? 'bg-surface-sunken font-semibold ring-2 ring-accent' : 'bg-surface',
      outside ? 'text-text-muted' : '',
    ]"
    :aria-label="label"
    :aria-current="cell.date === today ? 'date' : undefined"
    :data-testid="`calendar-day-${cell.date}`"
    @click="$emit('open', cell.date)"
  >
    <span class="text-sm">{{ dayNumber }}</span>
    <span class="flex h-2 items-center gap-1">
      <CalendarDotMark v-for="dot in dots" :key="dot" :dot="dot" :focus="cell.session?.focus" />
    </span>
  </button>
</template>
