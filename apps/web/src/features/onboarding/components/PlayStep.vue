<script setup lang="ts">
import { Intensity, MAX_PLAY_MINUTES, MIN_PLAY_MINUTES } from '@stamina/domain';
import { Checkbox } from '@stamina/ui-checkbox';
import { ChipGroup } from '@stamina/ui-chip-group';
import { Stepper } from '@stamina/ui-stepper';
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { PLAY_MINUTES_STEP, WEEKDAYS } from '../config.ts';
import { useFieldMessages } from '../composables/useFieldMessages.ts';
import { useWeekdayOptions } from '../composables/useWeekdayOptions.ts';
import type { StepEmits, StepProps } from '../types.ts';
import { pickedMany } from '../utils/picked-many.ts';
import { pickedOne } from '../utils/picked-one.ts';
import { toOptions } from '../utils/to-options.ts';
import FieldError from './FieldError.vue';
import StepFrame from './StepFrame.vue';

const props = defineProps<StepProps>();
const emit = defineEmits<StepEmits>();

const { t } = useI18n();
const message = useFieldMessages(() => props.errors);
const weekdayOptions = useWeekdayOptions();

const INTENSITIES = Object.values(Intensity);
const intensityOptions = computed(() =>
  toOptions(INTENSITIES, (intensity) => t(`onboarding.sport.intensity.options.${intensity}`)),
);
</script>

<template>
  <StepFrame
    :title="t('onboarding.play.title')"
    :step-number="stepNumber"
    :step-count="stepCount"
    :busy="busy"
    :error-key="errorKey"
    @next="emit('next')"
    @back="emit('back')"
  >
    <div class="flex flex-col gap-2">
      <ChipGroup
        :model-value="draft.playDays"
        :options="weekdayOptions"
        :label="t('onboarding.sport.playDays.label')"
        multiple
        @update:model-value="
          emit('update', { field: 'playDays', value: pickedMany($event, WEEKDAYS) })
        "
      />
      <Checkbox
        :model-value="draft.playVaries"
        @update:model-value="emit('update', { field: 'playVaries', value: $event })"
      >
        {{ t('onboarding.sport.playDays.varies') }}
      </Checkbox>
      <FieldError :message="message('playDays')" />
    </div>
    <Stepper
      :model-value="draft.playMinutes"
      :label="t('onboarding.sport.playMinutes.label')"
      :decrement-label="t('onboarding.sport.playMinutes.decrease')"
      :increment-label="t('onboarding.sport.playMinutes.increase')"
      :min="MIN_PLAY_MINUTES"
      :max="MAX_PLAY_MINUTES"
      :step="PLAY_MINUTES_STEP"
      :unit="t('onboarding.sport.playMinutes.unit')"
      @update:model-value="emit('update', { field: 'playMinutes', value: $event })"
    />
    <div class="flex flex-col gap-2">
      <ChipGroup
        :model-value="draft.playIntensity ?? null"
        :options="intensityOptions"
        :label="t('onboarding.sport.intensity.label')"
        @update:model-value="
          emit('update', { field: 'playIntensity', value: pickedOne($event, INTENSITIES) })
        "
      />
      <FieldError :message="message('playIntensity')" />
    </div>
    <p class="text-sm text-text-muted">{{ t('onboarding.sport.hotConditions') }}</p>
  </StepFrame>
</template>
