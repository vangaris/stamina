<script setup lang="ts">
import { Locale } from '@stamina/i18n';
import { Button, ButtonVariant } from '@stamina/ui-button';
import { TextField, TextFieldType } from '@stamina/ui-text-field';
import { MAX_EXERCISE_DISLIKES } from '@stamina/domain';
import { computed, onMounted } from 'vue';
import { useI18n } from 'vue-i18n';
import { useRouter } from 'vue-router';
import {
  ExerciseDislikesStatus,
  ExercisePicker,
  toggleExercise,
  useExerciseChoices,
} from '../../exercise-dislikes/index.ts';
import type { StepEmits, StepProps } from '../types.ts';
import StepFrame from './StepFrame.vue';

const props = defineProps<StepProps>();
const emit = defineEmits<StepEmits>();

const { t, locale } = useI18n();
const router = useRouter();
const choices = useExerciseChoices({
  onNavigate: (path) => void router.replace(path),
  locale: () => (locale.value === Locale.El ? Locale.El : Locale.En),
});
const { status, visible, query } = choices;
const full = computed(() => props.draft.avoidExerciseIds.length >= MAX_EXERCISE_DISLIKES);

onMounted(choices.load);
</script>

<template>
  <StepFrame
    :title="t('onboarding.avoid.title')"
    :step-number="stepNumber"
    :step-count="stepCount"
    :busy="busy"
    :error-key="errorKey"
    @next="emit('next')"
    @back="emit('back')"
  >
    <p class="text-base text-text-muted">{{ t('onboarding.avoid.intro') }}</p>
    <p
      v-if="status === ExerciseDislikesStatus.Loading"
      role="status"
      class="text-base text-text-muted"
      data-testid="avoid-loading"
    >
      {{ t('onboarding.avoid.loading') }}
    </p>
    <div
      v-else-if="status === ExerciseDislikesStatus.LoadFailed"
      class="flex flex-col gap-2"
      data-testid="avoid-failed"
    >
      <p role="alert" class="text-base text-text">{{ t('onboarding.avoid.loadFailed') }}</p>
      <Button :variant="ButtonVariant.Secondary" @click="choices.load">
        {{ t('onboarding.avoid.retry') }}
      </Button>
    </div>
    <template v-else>
      <TextField
        v-model="query"
        :label="t('settings.exercises.search')"
        :type="TextFieldType.Search"
        autocomplete="off"
        data-testid="avoid-search"
      />
      <p class="text-sm text-text-muted">
        {{
          t('settings.exercises.count', {
            count: draft.avoidExerciseIds.length,
            max: MAX_EXERCISE_DISLIKES,
          })
        }}
      </p>
      <ExercisePicker
        :options="visible"
        :selected="draft.avoidExerciseIds"
        :full="full"
        @toggle="
          emit('update', {
            field: 'avoidExerciseIds',
            value: toggleExercise(draft.avoidExerciseIds, $event),
          })
        "
      />
    </template>
    <p class="text-sm text-text-muted">{{ t('onboarding.avoid.skip') }}</p>
  </StepFrame>
</template>
