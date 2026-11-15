<script setup lang="ts">
import { Button, ButtonType } from '@stamina/ui-button';
import { ProgressBar } from '@stamina/ui-progress-bar';
import { computed, onMounted, ref, useId } from 'vue';
import { useI18n } from 'vue-i18n';
import type { StepFrameEmits, StepFrameProps } from '../types.ts';
import FieldError from './FieldError.vue';

const props = defineProps<StepFrameProps>();
const emit = defineEmits<StepFrameEmits>();

const { t } = useI18n();
const headingId = useId();
const heading = ref<HTMLElement | null>(null);

const isLast = computed(() => props.stepNumber === props.stepCount);
const stepText = computed(() =>
  t('onboarding.progress.step', { step: props.stepNumber, total: props.stepCount }),
);
const error = computed(() => (props.errorKey ? t(props.errorKey) : undefined));

// A new screen replaced the old one: move the keyboard and the screen reader to its heading.
onMounted(() => heading.value?.focus());
</script>

<template>
  <!-- A quiet page, not a boxed card: round back button and thin progress on top, one big
       headline, the fields, and the primary action pinned above the bottom edge. -->
  <section :aria-labelledby="headingId">
    <form class="flex flex-col gap-6" novalidate @submit.prevent="emit('next')">
      <div class="flex items-center gap-3">
        <button
          v-if="stepNumber > 1"
          type="button"
          class="flex min-h-tap min-w-tap shrink-0 cursor-pointer items-center justify-center rounded-pill border border-border bg-surface text-text focus-ring disabled:cursor-not-allowed disabled:opacity-50"
          :aria-label="t('onboarding.actions.back')"
          :disabled="busy"
          data-testid="onboarding-back"
          @click="emit('back')"
        >
          <span aria-hidden="true" class="text-lg">‹</span>
        </button>
        <div class="min-w-0 flex-1">
          <ProgressBar
            :value="stepNumber"
            :max="stepCount"
            :label="t('onboarding.progress.label')"
            :value-text="stepText"
          >
            <template #caption>{{ stepText }}</template>
          </ProgressBar>
        </div>
      </div>
      <h1
        :id="headingId"
        ref="heading"
        tabindex="-1"
        class="text-2xl font-medium text-text outline-none"
      >
        {{ title }}
      </h1>
      <slot />
      <FieldError :message="error" />
      <div
        class="sticky bottom-0 -mx-4 bg-bg px-4 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))]"
        data-testid="onboarding-actions"
      >
        <Button :type="ButtonType.Submit" :disabled="busy" block>
          {{ isLast ? t('onboarding.actions.finish') : t('onboarding.actions.next') }}
        </Button>
      </div>
    </form>
  </section>
</template>
