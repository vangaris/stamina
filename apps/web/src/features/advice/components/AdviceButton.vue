<script setup lang="ts">
import { ADVICE_QUESTIONS, type AdviceQuestion } from '@stamina/contracts';
import { AdviceSheet } from '@stamina/ui-advice-sheet';
import { Icon, IconName } from '@stamina/ui-icon';
import { Button, ButtonVariant } from '@stamina/ui-button';
import { computed, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { useRouter } from 'vue-router';
import type { RoutePath } from '../../../enums/route-path.ts';
import { toOptionLabel } from '../../adaptation/index.ts';
import { ChangeFlowSheet, useSuggestionFlow } from '../../change-flow/index.ts';
import { useAdvice } from '../composables/useAdvice.ts';
import type { AdviceButtonEmits, AdviceButtonProps } from '../types.ts';

const props = defineProps<AdviceButtonProps>();
const emit = defineEmits<AdviceButtonEmits>();

const { t } = useI18n();
const router = useRouter();
const onNavigate = (path: RoutePath) => void router.replace(path);
const advice = useAdvice({ onNavigate });
const suggestion = useSuggestionFlow({ onNavigate, onChanged: () => emit('changed') });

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

/** Closes the answer and opens the Change flow for the suggestion that came with it. */
async function changePlan() {
  const id = advice.suggestionId.value;
  open.value = false;
  if (id !== undefined) await suggestion.openFor(id);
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
    <Icon :name="IconName.Advice" />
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
  >
    <template v-if="advice.suggestionId.value" #after-answer>
      <Button
        :variant="ButtonVariant.Secondary"
        block
        data-testid="advice-change-plan"
        @click="changePlan"
      >
        {{ t('advice.changePlan') }}
      </Button>
    </template>
  </AdviceSheet>
  <ChangeFlowSheet
    v-if="suggestion.choosing.value"
    v-model:open="suggestion.open.value"
    :adaptation-id="suggestion.choosing.value.id"
    :option-label="(change) => toOptionLabel(change, t)"
    @choose="suggestion.choose"
    @keep="suggestion.keep"
  />
</template>
