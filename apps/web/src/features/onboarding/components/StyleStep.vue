<script setup lang="ts">
import type { TrainingStyle } from '@stamina/domain';
import { Select } from '@stamina/ui-select';
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { fromStyleChoice, NO_STYLE, toStyleOptions } from '../../training-style/index.ts';
import type { StepEmits, StepProps } from '../types.ts';
import StepFrame from './StepFrame.vue';

const props = defineProps<StepProps>();
const emit = defineEmits<StepEmits>();

const { t } = useI18n();
const options = computed(() =>
  toStyleOptions(
    (style: TrainingStyle) => t(`settings.style.styles.${style}`),
    t('settings.style.none'),
  ),
);
const choice = computed({
  get: () => props.draft.trainingStyle ?? NO_STYLE,
  set: (value: string) => emit('update', { field: 'trainingStyle', value: fromStyleChoice(value) }),
});
</script>

<template>
  <StepFrame
    :title="t('onboarding.style.title')"
    :step-number="stepNumber"
    :step-count="stepCount"
    :busy="busy"
    :error-key="errorKey"
    @next="emit('next')"
    @back="emit('back')"
  >
    <p class="text-base text-text-muted">{{ t('onboarding.style.intro') }}</p>
    <Select
      v-model="choice"
      :label="t('settings.style.label')"
      :placeholder="t('settings.style.none')"
      :options="options"
      data-testid="onboarding-style-select"
    />
    <p class="text-sm text-text-muted">{{ t('onboarding.style.skip') }}</p>
  </StepFrame>
</template>
