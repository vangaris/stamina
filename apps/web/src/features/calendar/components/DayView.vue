<script setup lang="ts">
import { EventList } from '../../calendar-event/index.ts';
import { SessionFocusTag } from '../../program/index.ts';
import { TodayContainer } from '../../today/index.ts';
import { AdviceTopicKind } from '@stamina/contracts';
import { Button, ButtonVariant } from '@stamina/ui-button';
import { Card } from '@stamina/ui-card';
import { useI18n } from 'vue-i18n';
import { AdviceButton } from '../../advice/index.ts';
import { DAY_HEADING_FORMAT } from '../config.ts';
import type { DayViewProps } from '../types.ts';
import { formatCalendarDate } from '../utils/format-calendar-date.ts';

defineProps<DayViewProps>();
defineEmits<{ openSession: [sessionId: string]; changed: [] }>();

const { t } = useI18n();
</script>

<template>
  <div class="flex flex-col gap-3" data-testid="calendar-day">
    <div class="flex items-center justify-between gap-2">
      <p class="text-sm text-text-muted">
        {{ t(`meals.dayType.${cell.dayType}`) }}
        <template v-if="cell.date === today"> · {{ t('calendar.today') }}</template>
      </p>
      <AdviceButton
        :topic="{ kind: AdviceTopicKind.Day, date: cell.date }"
        :label="formatCalendarDate(cell.date, locale, DAY_HEADING_FORMAT)"
        @changed="$emit('changed')"
      />
    </div>
    <!-- Today holds the Check-in, water, suggestions, the timeline and "I played"; other days show the plan as the Calendar read it. -->
    <TodayContainer v-if="cell.date === today" embedded />
    <Card v-else-if="cell.session" data-testid="calendar-day-session">
      <div class="flex flex-col gap-3">
        <div class="flex items-start justify-between gap-2">
          <div class="flex flex-col">
            <span class="text-base font-semibold">
              <SessionFocusTag :focus="cell.session.focus" />
            </span>
            <span class="text-sm text-text-muted">
              {{ t('program.session.minutes', { minutes: cell.session.minutes }) }}
              ·
              {{ t(`calendar.session.status.${cell.session.status}`) }}
            </span>
          </div>
          <AdviceButton
            :topic="{ kind: AdviceTopicKind.Session, sessionId: cell.session.id }"
            :label="`${formatCalendarDate(cell.date, locale, DAY_HEADING_FORMAT)} · ${t(`program.focus.${cell.session.focus}`)}`"
          />
        </div>
        <Button :variant="ButtonVariant.Secondary" @click="$emit('openSession', cell.session.id)">
          {{ t('calendar.session.open') }}
        </Button>
      </div>
    </Card>
    <Card
      v-for="activity in cell.activities"
      :key="activity.id"
      data-testid="calendar-day-activity"
    >
      <EventList
        v-if="activity.eventKind"
        :events="[{ id: activity.id, kind: activity.eventKind }]"
        @changed="$emit('changed')"
      />
      <div v-else class="flex flex-col">
        <span class="text-base font-semibold">
          {{ t(activity.planned ? 'calendar.activity.planned' : 'calendar.activity.logged') }}
        </span>
        <span class="text-sm text-text-muted">
          {{ t(`onboarding.sport.intensity.options.${activity.intensity}`) }}
        </span>
      </div>
    </Card>
    <p v-if="cell.poorCheckin" class="text-sm text-text" data-testid="calendar-day-checkin">
      {{ t('calendar.lowCheckin') }}
    </p>
    <p
      v-if="!cell.session && cell.activities.length === 0"
      class="text-sm text-text-muted"
      data-testid="calendar-day-empty"
    >
      {{ t('calendar.empty') }}
    </p>
  </div>
</template>
