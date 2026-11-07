<script setup lang="ts">
import { Button, ButtonVariant } from '@stamina/ui-button';
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import type { AnotherIdeaButtonEmits, AnotherIdeaButtonProps } from '../types.ts';

const props = defineProps<AnotherIdeaButtonProps>();
const emit = defineEmits<AnotherIdeaButtonEmits>();

const { t } = useI18n();
const name = computed(() => props.meal.title ?? t(`today.meal.slot.${props.meal.slot}`));

/** Not natively disabled while busy, so focus stays on the button; a tap is ignored instead. */
function ask() {
  if (props.busy) return;
  emit('another', props.meal.index);
}
</script>

<template>
  <Button
    :variant="ButtonVariant.Secondary"
    :aria-disabled="busy"
    :class="busy && 'cursor-not-allowed opacity-50'"
    :aria-label="t('meals.meal.anotherIdeaLabel', { meal: name })"
    :data-testid="`${scope}-${meal.index}-another`"
    @click="ask"
  >
    {{ t('meals.meal.anotherIdea') }}
  </Button>
  <span
    role="status"
    aria-live="polite"
    class="sr-only"
    :data-testid="`${scope}-${meal.index}-another-busy`"
  >
    {{ busy ? t('meals.meal.anotherIdeaBusy') : '' }}
  </span>
</template>
