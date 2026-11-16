<script setup lang="ts">
import { Button, ButtonVariant } from '@stamina/ui-button';
import { ProgressBar, ProgressBarTone } from '@stamina/ui-progress-bar';
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { WATER_AMOUNTS } from '../../nutrition/index.ts';
import type { TodayWaterBarEmits, TodayWaterBarProps } from '../types.ts';

const props = defineProps<TodayWaterBarProps>();
const emit = defineEmits<TodayWaterBarEmits>();

const { t } = useI18n();
const progress = computed(() =>
  t('today.water.progress', { ml: props.ml, target: props.targetMl }),
);
</script>

<template>
  <section
    class="flex flex-col gap-2 rounded-md border border-border px-3 py-2"
    :aria-label="t('today.water.title')"
    data-testid="today-water"
  >
    <ProgressBar
      :value="ml"
      :max="targetMl"
      :label="t('today.water.title')"
      :value-text="progress"
      :tone="ProgressBarTone.Accent"
      show-label
      data-testid="water-bar"
    />
    <div class="flex items-center gap-2">
      <p role="status" aria-live="polite" class="flex-1 text-sm text-text-muted tabular-nums">
        {{ progress }}
      </p>
      <Button
        v-for="amount in WATER_AMOUNTS"
        :key="amount"
        :variant="ButtonVariant.Secondary"
        :aria-label="t('meals.water.addLabel', { ml: amount })"
        :data-testid="`today-water-add-${amount}`"
        @click="emit('log', amount)"
      >
        {{ t('meals.water.add', { ml: amount }) }}
      </Button>
    </div>
  </section>
</template>
