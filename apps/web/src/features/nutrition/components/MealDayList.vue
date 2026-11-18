<script setup lang="ts">
import { Card, CardElement } from '@stamina/ui-card';
import { Carousel } from '@stamina/ui-carousel';
import { ref, useId } from 'vue';
import { useI18n } from 'vue-i18n';
import { useAnotherIdeaAnnouncement } from '../composables/useAnotherIdeaAnnouncement.ts';
import { useMealLogAnnouncement } from '../composables/useMealLogAnnouncement.ts';
import type { MealDayListEmits, MealDayListProps, MealView } from '../types.ts';
import MealDaySlide from './MealDaySlide.vue';

const props = defineProps<MealDayListProps>();
const emit = defineEmits<MealDayListEmits>();

const { t } = useI18n();
const headingId = useId();
const announcement = ref('');
/** The meal in view; the day opens on the next meal. */
const position = ref(props.startIndex);
const another = useAnotherIdeaAnnouncement(
  () => props.anotherDone,
  (index) => props.meals.find((meal) => meal.index === index),
  (text) => {
    announcement.value = text;
  },
);

useMealLogAnnouncement(
  () => props.meals,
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
      <Carousel
        v-model="position"
        :count="meals.length"
        :label="t('meals.meal.day.carousel')"
        :previous-label="t('meals.meal.day.previous')"
        :next-label="t('meals.meal.day.next')"
        :slide-label="(index, total) => t('meals.meal.day.slide', { position: index + 1, total })"
      >
        <template #slide="{ index }">
          <MealDaySlide
            v-if="meals[index]"
            :meal="meals[index]"
            :locale="locale"
            :another-busy="anotherBusy"
            @log="(mealIndex, status) => emit('log', mealIndex, status)"
            @another="(mealIndex) => askAnother(meals[index]!, mealIndex)"
          />
        </template>
      </Carousel>
    </div>
    <p role="status" aria-live="polite" class="sr-only" data-testid="meal-day-announcement">
      {{ announcement }}
    </p>
  </Card>
</template>
