<script setup lang="ts">
import { Weekday } from '@stamina/domain';
import { useI18n } from 'vue-i18n';
import type { MonthViewProps } from '../types.ts';
import DayCell from './DayCell.vue';

const props = defineProps<MonthViewProps>();
defineEmits<{ open: [date: string] }>();

const { t } = useI18n();
/** Weeks start on Monday, like the cells the server is asked for. */
const WEEK_HEADINGS = [
  Weekday.Mon,
  Weekday.Tue,
  Weekday.Wed,
  Weekday.Thu,
  Weekday.Fri,
  Weekday.Sat,
  Weekday.Sun,
] as const;

const inMonth = (date: string) => date.slice(0, 7) === props.anchor.slice(0, 7);
</script>

<template>
  <div class="flex flex-col gap-2" data-testid="calendar-month">
    <div class="grid grid-cols-7 gap-1 text-center text-xs text-text-muted" aria-hidden="true">
      <span v-for="day in WEEK_HEADINGS" :key="day">{{ t(`onboarding.weekdays.${day}`) }}</span>
    </div>
    <div class="grid grid-cols-7 gap-1">
      <DayCell
        v-for="cell in cells"
        :key="cell.date"
        :cell="cell"
        :today="today"
        :locale="locale"
        :outside="!inMonth(cell.date)"
        @open="(date) => $emit('open', date)"
      />
    </div>
  </div>
</template>
