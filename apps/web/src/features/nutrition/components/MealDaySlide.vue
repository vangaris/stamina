<script setup lang="ts">
import { AdviceTopicKind } from '@stamina/contracts';
import { useI18n } from 'vue-i18n';
import { AdviceButton } from '../../advice/index.ts';
import { MealScope } from '../enums/meal-scope.ts';
import type { MealDaySlideEmits, MealDaySlideProps } from '../types.ts';
import AnotherIdeaButton from './AnotherIdeaButton.vue';
import MealButtons from './MealButtons.vue';

defineProps<MealDaySlideProps>();
const emit = defineEmits<MealDaySlideEmits>();

const { t } = useI18n();
</script>

<template>
  <div
    class="flex h-full flex-col gap-2 rounded-lg border border-border bg-surface p-4"
    :data-testid="`meal-day-${meal.index}`"
    :data-status="meal.status ?? 'open'"
  >
    <p class="text-sm text-text-muted">
      {{ t('meals.meal.slotAt', { slot: t(`today.meal.slot.${meal.slot}`), time: meal.time }) }}
    </p>
    <div class="flex items-start justify-between gap-2">
      <p
        v-if="meal.title"
        class="min-w-0 text-base font-semibold text-text"
        data-testid="meal-day-title"
      >
        {{ meal.title }}
      </p>
      <p v-else class="min-w-0 text-base text-text">{{ t('meals.meal.noIdea') }}</p>
      <AdviceButton
        v-if="meal.title && meal.ingredientIds.length > 0"
        :topic="{ kind: AdviceTopicKind.Meal, ingredientIds: [...meal.ingredientIds] }"
        :label="`${t(`today.meal.slot.${meal.slot}`)} · ${meal.title}`"
      />
    </div>
    <p v-if="meal.suggestedByAi" class="text-sm text-text-muted" data-testid="meal-day-ai-label">
      {{ t('meals.meal.suggestedByAi') }}
    </p>
    <p v-if="meal.note" class="text-sm text-text" data-testid="meal-day-note">{{ meal.note }}</p>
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
      @another="(index) => emit('another', index)"
    />
  </div>
</template>
