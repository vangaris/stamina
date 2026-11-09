<script setup lang="ts">
import { useId } from 'vue';
import { DEFAULT_ROWS } from '../config.ts';
import type { TextAreaProps } from '../types.ts';

withDefaults(defineProps<TextAreaProps>(), {
  hint: undefined,
  maxlength: undefined,
  rows: DEFAULT_ROWS,
  disabled: false,
});
const model = defineModel<string>({ default: '' });

const inputId = useId();
const hintId = useId();
</script>

<template>
  <div class="flex flex-col gap-1">
    <label :for="inputId" class="text-sm font-medium text-text">{{ label }}</label>
    <textarea
      :id="inputId"
      v-model="model"
      :rows="rows"
      :maxlength="maxlength"
      :disabled="disabled"
      :aria-describedby="hint ? hintId : undefined"
      class="min-h-tap w-full resize-y rounded-md border-2 border-border-strong bg-surface px-3 py-2 text-base text-text placeholder:text-text-muted focus-ring disabled:cursor-not-allowed disabled:bg-surface-sunken disabled:opacity-50"
    />
    <p v-if="hint" :id="hintId" class="text-sm text-text-muted">{{ hint }}</p>
  </div>
</template>
