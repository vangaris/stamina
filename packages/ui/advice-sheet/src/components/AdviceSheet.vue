<script setup lang="ts">
import { Button, ButtonVariant } from '@stamina/ui-button';
import { Sheet } from '@stamina/ui-sheet';
import { AdviceSheetStatus } from '../enums/advice-sheet-status.ts';
import type { AdviceSheetEmits, AdviceSheetProps } from '../types.ts';

defineProps<AdviceSheetProps>();
const emit = defineEmits<AdviceSheetEmits>();

const open = defineModel<boolean>('open', { default: false });
</script>

<template>
  <Sheet v-model:open="open" :title="title" :close-label="closeLabel">
    <div class="flex flex-col gap-4">
      <p
        class="inline-flex flex-wrap items-baseline gap-x-2 self-start rounded-pill bg-surface-sunken px-4 py-2 text-sm"
        data-testid="advice-topic"
      >
        <span class="text-text-muted">{{ aboutLabel }}</span>
        <!-- A real space, so a screen reader reads two words, not one. -->
        {{ ' ' }}
        <span class="font-semibold text-text">{{ topic }}</span>
      </p>

      <ul
        v-if="status === AdviceSheetStatus.Idle"
        class="flex flex-col gap-2"
        :aria-label="questionsLabel"
        data-testid="advice-questions"
      >
        <li v-for="question in questions" :key="question.id">
          <Button
            :variant="ButtonVariant.Secondary"
            block
            :data-testid="`advice-question-${question.id}`"
            @click="emit('ask', question.id)"
          >
            {{ question.label }}
          </Button>
        </li>
      </ul>

      <template v-else>
        <p v-if="asked" class="text-base font-semibold" data-testid="advice-asked">{{ asked }}</p>
        <div aria-live="polite" class="flex flex-col gap-3">
          <p
            v-if="status === AdviceSheetStatus.Loading"
            role="status"
            class="text-base text-text-muted"
            data-testid="advice-loading"
          >
            {{ loadingText }}
          </p>
          <p
            v-else-if="status === AdviceSheetStatus.Answered"
            class="text-base text-text"
            data-testid="advice-answer"
          >
            {{ answer }}
          </p>
          <p v-else class="text-base text-text" data-testid="advice-unavailable">
            {{ unavailableText }}
          </p>
        </div>
        <!-- What the parent offers once there is an answer: a follow-up action. -->
        <slot v-if="status === AdviceSheetStatus.Answered" name="after-answer" />
        <Button
          v-if="status !== AdviceSheetStatus.Loading"
          :variant="ButtonVariant.Secondary"
          block
          data-testid="advice-ask-another"
          @click="emit('ask-another')"
        >
          {{ askAnotherLabel }}
        </Button>
      </template>
    </div>
  </Sheet>
</template>
