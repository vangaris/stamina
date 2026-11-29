<script setup lang="ts">
import { AdviceTopicKind } from '@stamina/contracts';
import { Button, ButtonVariant } from '@stamina/ui-button';
import { Card } from '@stamina/ui-card';
import { Icon, IconName } from '@stamina/ui-icon';
import { Tabs } from '@stamina/ui-tabs';
import { computed, onMounted } from 'vue';
import { useI18n } from 'vue-i18n';
import { useRouter } from 'vue-router';
import { RouteName } from '../../../enums/route-name.ts';
import { i18n } from '../../../i18n.ts';
import { AdviceButton } from '../../advice/index.ts';
import { AddEventSheet } from '../../calendar-event/index.ts';
import { useCalendar } from '../composables/useCalendar.ts';
import { CalendarStatus } from '../enums/calendar-status.ts';
import { CalendarView } from '../enums/calendar-view.ts';
import { formatRangeLabel } from '../utils/format-range-label.ts';
import DayView from './DayView.vue';
import MonthView from './MonthView.vue';
import WeekView from './WeekView.vue';

const { t } = useI18n();
const { locale } = i18n.global;
const router = useRouter();
const flow = useCalendar({ onNavigate: (path) => void router.replace(path) });
const { view, anchor, status, messageKey, cells, dayCell, range } = flow;

const heading = computed(() =>
  formatRangeLabel(view.value, anchor.value, range.value, locale.value),
);
const items = computed(() =>
  Object.values(CalendarView).map((id) => ({ id, label: t(`calendar.view.${id}`) })),
);
const activeView = computed({
  get: () => view.value,
  set: (next: string) => void flow.setView(next as CalendarView),
});

function openSession(sessionId: string) {
  void router.push({ name: RouteName.SessionDetail, params: { sessionId } });
}

onMounted(flow.load);
</script>

<template>
  <section class="flex flex-col gap-4">
    <div class="flex flex-wrap items-center justify-between gap-2">
      <!-- The smaller heading until "Add an event" leaves this row (tickets 57 and 59): at title
           size the Greek name and both buttons do not fit a phone. -->
      <h1 class="type-heading">{{ t('nav.calendar') }}</h1>
      <div class="flex items-center gap-2">
        <AddEventSheet @changed="flow.refresh" />
        <AdviceButton :topic="{ kind: AdviceTopicKind.Plan }" :label="t('advice.topic.plan')" />
      </div>
    </div>
    <Tabs v-model="activeView" :items="items" :label="t('calendar.viewLabel')">
      <template v-for="id in Object.values(CalendarView)" :key="id" #[id]>
        <div class="flex flex-col gap-3 pt-3">
          <div class="flex items-center justify-between gap-2">
            <Button
              :variant="ButtonVariant.Secondary"
              :aria-label="t('calendar.previous')"
              data-testid="calendar-previous"
              @click="flow.previous"
            >
              <Icon :name="IconName.Previous" />
            </Button>
            <h2 class="text-center text-base font-semibold" data-testid="calendar-heading">
              {{ heading }}
            </h2>
            <Button
              :variant="ButtonVariant.Secondary"
              :aria-label="t('calendar.next')"
              data-testid="calendar-next"
              @click="flow.next"
            >
              <Icon :name="IconName.Next" />
            </Button>
          </div>
          <Button
            :variant="ButtonVariant.Secondary"
            data-testid="calendar-today"
            @click="flow.goToday"
          >
            {{ t('calendar.today') }}
          </Button>
          <p
            v-if="status === CalendarStatus.Loading"
            role="status"
            class="text-base text-text-muted"
          >
            {{ t('calendar.loading') }}
          </p>
          <Card v-else-if="status === CalendarStatus.Failed" data-testid="calendar-failed">
            <div class="flex flex-col gap-3">
              <p role="alert" class="text-base text-text">{{ messageKey ? t(messageKey) : '' }}</p>
              <Button :variant="ButtonVariant.Secondary" @click="flow.load">
                {{ t('calendar.retry') }}
              </Button>
            </div>
          </Card>
          <template v-else>
            <DayView
              v-if="id === CalendarView.Day && dayCell"
              :cell="dayCell"
              :today="flow.today()"
              :locale="locale"
              @open-session="openSession"
              @changed="flow.refresh"
            />
            <div
              v-else-if="id === CalendarView.Week && cells[0]"
              class="flex items-center justify-between gap-2"
            >
              <p class="text-sm text-text-muted">{{ t('calendar.weekAdvice') }}</p>
              <AdviceButton
                :topic="{ kind: AdviceTopicKind.Week, startsOn: cells[0].date }"
                :label="heading"
                @changed="flow.refresh"
              />
            </div>
            <WeekView
              v-if="id === CalendarView.Week"
              :cells="cells"
              :today="flow.today()"
              :locale="locale"
              @open="flow.openDay"
            />
            <MonthView
              v-else-if="id === CalendarView.Month"
              :cells="cells"
              :anchor="anchor"
              :today="flow.today()"
              :locale="locale"
              @open="flow.openDay"
            />
          </template>
        </div>
      </template>
    </Tabs>
  </section>
</template>
