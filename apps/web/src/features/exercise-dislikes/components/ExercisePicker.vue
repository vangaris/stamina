<script setup lang="ts">
import { Checkbox } from '@stamina/ui-checkbox';
import { useI18n } from 'vue-i18n';
import type { ExercisePickerEmits, ExercisePickerProps } from '../types.ts';

defineProps<ExercisePickerProps>();
const emit = defineEmits<ExercisePickerEmits>();

const { t } = useI18n();
</script>

<template>
  <p v-if="options.length === 0" class="text-base text-text-muted" data-testid="exercise-empty">
    {{ t('settings.exercises.empty') }}
  </p>
  <ul
    v-else
    class="flex flex-col gap-1"
    :aria-label="t('settings.exercises.listLabel')"
    data-testid="exercise-list"
  >
    <li v-for="option in options" :key="option.id">
      <Checkbox
        :model-value="selected.includes(option.id)"
        :disabled="full && !selected.includes(option.id)"
        @update:model-value="emit('toggle', option.id)"
      >
        {{ option.label }}
      </Checkbox>
    </li>
  </ul>
</template>
