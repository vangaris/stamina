<script setup lang="ts">
import { Button, ButtonVariant } from '@stamina/ui-button';
import { TextField } from '@stamina/ui-text-field';
import { MAX_DISLIKE_LENGTH, MAX_DISLIKES } from '@stamina/domain';
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import type { DislikeFieldEmits, DislikeFieldProps } from '../types.ts';
import { DISLIKE_INPUT_ID } from '../utils/focus-unlock-field.ts';

const props = defineProps<DislikeFieldProps>();
const emit = defineEmits<DislikeFieldEmits>();
const text = defineModel<string>({ required: true });

const { t } = useI18n();
const full = computed(() => props.dislikes.length >= MAX_DISLIKES);
</script>

<template>
  <div class="flex flex-col gap-2">
    <TextField
      :id="DISLIKE_INPUT_ID"
      v-model="text"
      :label="t('meals.unlock.dislikes.label')"
      :hint="t('meals.unlock.dislikes.hint', { max: MAX_DISLIKES })"
      :maxlength="MAX_DISLIKE_LENGTH"
      :readonly="full"
      :aria-disabled="full ? 'true' : undefined"
      autocomplete="off"
      data-testid="unlock-dislike"
      @keydown.enter.prevent="emit('add')"
    />
    <Button
      :variant="ButtonVariant.Secondary"
      :disabled="full"
      data-testid="unlock-dislike-add"
      @click="emit('add')"
    >
      {{ t('meals.unlock.dislikes.add') }}
    </Button>
    <ul
      v-if="dislikes.length > 0"
      class="flex flex-wrap gap-2"
      :aria-label="t('meals.unlock.dislikes.listLabel')"
      data-testid="unlock-dislikes"
    >
      <li v-for="dislike in dislikes" :key="dislike">
        <button
          type="button"
          class="inline-flex min-h-tap items-center gap-1 rounded-pill border-2 border-border-strong bg-surface px-4 text-sm font-medium text-text focus-ring"
          :aria-label="t('meals.unlock.dislikes.remove', { name: dislike })"
          @click="emit('remove', dislike)"
        >
          <span aria-hidden="true">{{ dislike }} ×</span>
        </button>
      </li>
    </ul>
  </div>
</template>
