<script setup lang="ts">
import { SportKind } from '@stamina/contracts';
import { OTHER_SPORT_NAME_MAX_LENGTH } from '@stamina/domain';
import { ChipGroup, ChipGroupLayout } from '@stamina/ui-chip-group';
import { TextField } from '@stamina/ui-text-field';
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { SPORT_CHOICES } from '../config.ts';
import { useFieldMessages } from '../composables/useFieldMessages.ts';
import type { StepEmits, StepProps } from '../types.ts';
import { pickedOne } from '../utils/picked-one.ts';
import { toOptions } from '../utils/to-options.ts';
import FieldError from './FieldError.vue';
import StepFrame from './StepFrame.vue';

const props = defineProps<StepProps>();
const emit = defineEmits<StepEmits>();

const { t } = useI18n();
const message = useFieldMessages(() => props.errors);

const sportOptions = computed(() =>
  toOptions(SPORT_CHOICES, (sport) => t(`onboarding.sport.sport.options.${sport}`)),
);
</script>

<template>
  <StepFrame
    :title="t('onboarding.sport.title')"
    :step-number="stepNumber"
    :step-count="stepCount"
    :busy="busy"
    :error-key="errorKey"
    @next="emit('next')"
    @back="emit('back')"
  >
    <div class="flex flex-col gap-2">
      <ChipGroup
        :model-value="draft.sport ?? null"
        :options="sportOptions"
        :label="t('onboarding.sport.sport.label')"
        :layout="ChipGroupLayout.Cards"
        @update:model-value="
          emit('update', {
            field: 'sport',
            value: pickedOne($event, SPORT_CHOICES),
          })
        "
      />
      <FieldError :message="message('sport')" />
    </div>
    <TextField
      v-if="draft.sport === SportKind.Other"
      :model-value="draft.otherSportName"
      :label="t('onboarding.sport.otherName.label')"
      :hint="t('onboarding.sport.otherName.hint')"
      :error="message('otherSportName')"
      :maxlength="OTHER_SPORT_NAME_MAX_LENGTH"
      required
      @update:model-value="emit('update', { field: 'otherSportName', value: $event })"
    />
  </StepFrame>
</template>
