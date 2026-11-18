<script setup lang="ts">
import { ADVICE_QUESTIONS, type AdviceQuestion } from '@stamina/contracts';
import { AdviceSheet } from '@stamina/ui-advice-sheet';
import { computed, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { useRouter } from 'vue-router';
import { useAdvice } from '../composables/useAdvice.ts';
import type { AdviceButtonProps } from '../types.ts';

const props = defineProps<AdviceButtonProps>();

const { t } = useI18n();
const router = useRouter();
const advice = useAdvice({ onNavigate: (path) => void router.replace(path) });

const open = ref(false);
/** The sheet is built the first time it is wanted, so a screen with many buttons stays light. */
const built = ref(false);

const questions = computed(() =>
  ADVICE_QUESTIONS[props.topic.kind].map((id) => ({ id, label: t(`advice.questions.${id}`) })),
);
const asked = computed(() =>
  advice.asked.value ? t(`advice.questions.${advice.asked.value}`) : undefined,
);

function show() {
  built.value = true;
  open.value = true;
}

function ask(id: string) {
  const question = questions.value.find((candidate) => candidate.id === id);
  if (question) void advice.ask(props.topic, question.id as AdviceQuestion);
}

// Closing the sheet forgets the conversation: the next opening starts at the questions.
watch(open, (isOpen) => {
  if (!isOpen) advice.reset();
});
</script>

<template>
  <button
    type="button"
    class="inline-flex size-tap shrink-0 cursor-pointer items-center justify-center rounded-pill border border-border bg-surface text-text hover:bg-surface-sunken focus-ring"
    :aria-label="t('advice.button', { topic: label })"
    data-testid="advice-button"
    @click="show"
  >
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="2"
      stroke-linecap="round"
      stroke-linejoin="round"
      class="size-6"
    >
      <path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12Z" />
      <path d="M12 16v.01M9.8 9.6a2.3 2.3 0 0 1 4.4.9c0 1.5-2.2 1.9-2.2 3" />
    </svg>
  </button>
  <AdviceSheet
    v-if="built"
    v-model:open="open"
    :title="t('advice.title')"
    :close-label="t('advice.close')"
    :about-label="t('advice.about')"
    :topic="label"
    :questions="questions"
    :questions-label="t('advice.questionsLabel')"
    :status="advice.status.value"
    :asked="asked"
    :answer="advice.answer.value"
    :loading-text="t('advice.loading')"
    :unavailable-text="t(advice.messageKey.value)"
    :ask-another-label="t('advice.askAnother')"
    @ask="ask"
    @ask-another="advice.reset"
  />
</template>
