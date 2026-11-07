<script setup lang="ts">
import { Card, CardElement } from '@stamina/ui-card';
import { ref, useId } from 'vue';
import { useI18n } from 'vue-i18n';
import { useAnotherIdeaAnnouncement } from '../composables/useAnotherIdeaAnnouncement.ts';
import type { MealDayListEmits, MealDayListProps, MealView } from '../types.ts';
import { MealScope } from '../enums/meal-scope.ts';
import AnotherIdeaButton from './AnotherIdeaButton.vue';
import MealButtons from './MealButtons.vue';

const props = defineProps<MealDayListProps>();
const emit = defineEmits<MealDayListEmits>();

const { t } = useI18n();
const headingId = useId();
const announcement = ref('');
const another = useAnotherIdeaAnnouncement(
  () => props.anotherDone,
  (index) => props.meals.find((meal) => meal.index === index),
  (text) => {
    announcement.value = text;
  },
);

function askAnother(meal: MealView, index: number) {
  another.ask(meal);
  emit('another', index);
}
</script>

<template>
  <Card :as="CardElement.Section" :labelled-by="headingId" data-testid="meal-day">
    <div class="flex flex-col gap-3">
      <h2 :id="headingId" class="text-base font-semibold">{{ t('meals.meal.day.title') }}</h2>
      <ul class="flex flex-col gap-4">
        <li
          v-for="meal in meals"
          :key="meal.index"
          class="flex flex-col gap-2"
          :data-testid="`meal-day-${meal.index}`"
          :data-status="meal.status ?? 'open'"
        >
          <p class="text-sm text-text-muted">
            {{
              t('meals.meal.slotAt', { slot: t(`today.meal.slot.${meal.slot}`), time: meal.time })
            }}
          </p>
          <p
            v-if="meal.title"
            class="text-base font-semibold text-text"
            data-testid="meal-day-title"
          >
            {{ meal.title }}
          </p>
          <p v-else class="text-base text-text">{{ t('meals.meal.noIdea') }}</p>
          <p
            v-if="meal.suggestedByAi"
            class="text-sm text-text-muted"
            data-testid="meal-day-ai-label"
          >
            {{ t('meals.meal.suggestedByAi') }}
          </p>
          <p v-if="meal.note" class="text-sm text-text" data-testid="meal-day-note">
            {{ meal.note }}
          </p>
          <p v-if="meal.status" class="text-sm text-text-muted" data-testid="meal-day-status">
            {{ t('meals.meal.logged', { status: t(`meals.meal.status.${meal.status}`) }) }}
          </p>
          <MealButtons
            :meal="meal"
            :scope="MealScope.MealDay"
            @log="(index, status) => emit('log', index, status)"
          />
          <AnotherIdeaButton
            v-if="!meal.status"
            :meal="meal"
            :scope="MealScope.MealDay"
            :busy="anotherBusy"
            @another="(index) => askAnother(meal, index)"
          />
        </li>
      </ul>
    </div>
    <p role="status" aria-live="polite" class="sr-only" data-testid="meal-day-announcement">
      {{ announcement }}
    </p>
  </Card>
</template>
