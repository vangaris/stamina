<script setup lang="ts">
import { SessionFocusTag } from '../../program/index.ts';
import { weekdayOf } from '@stamina/domain';
import { Card } from '@stamina/ui-card';
import { useI18n } from 'vue-i18n';
import { SHORT_DAY_FORMAT } from '../config.ts';
import type { CalendarViewProps } from '../types.ts';
import { formatCalendarDate } from '../utils/format-calendar-date.ts';
import { toCellDots } from '../utils/to-cell-dots.ts';
import CalendarDotMark from './CalendarDotMark.vue';

defineProps<CalendarViewProps>();
defineEmits<{ open: [date: string] }>();

const { t } = useI18n();
</script>

<template>
  <ul class="flex flex-col gap-2" data-testid="calendar-week">
    <li v-for="cell in cells" :key="cell.date">
      <button
        type="button"
        class="w-full cursor-pointer text-left focus-ring"
        :aria-current="cell.date === today ? 'date' : undefined"
        :data-testid="`calendar-day-${cell.date}`"
        @click="$emit('open', cell.date)"
      >
        <Card>
          <div class="flex items-start justify-between gap-3">
            <div class="flex flex-col">
              <span class="text-base font-semibold">
                {{ t(`onboarding.weekdays.${weekdayOf(cell.date)}`) }}
                {{ formatCalendarDate(cell.date, locale, SHORT_DAY_FORMAT) }}
              </span>
              <span v-if="cell.date === today" class="text-sm text-text-muted">
                {{ t('calendar.today') }}
              </span>
            </div>
            <span class="flex items-center gap-1 pt-1">
              <CalendarDotMark
                v-for="dot in toCellDots(cell)"
                :key="dot"
                :dot="dot"
                :focus="cell.session?.focus"
              />
            </span>
          </div>
          <p class="mt-2 flex flex-wrap items-center gap-2 text-sm text-text">
            <template v-if="cell.session">
              <SessionFocusTag :focus="cell.session.focus" />
              {{ t('program.session.minutes', { minutes: cell.session.minutes }) }}
            </template>
            <template v-else>{{ t(`meals.dayType.${cell.dayType}`) }}</template>
          </p>
          <p v-if="cell.activities.length" class="text-sm text-text-muted">
            {{ t('calendar.activities', { count: cell.activities.length }) }}
          </p>
        </Card>
      </button>
    </li>
  </ul>
</template>
