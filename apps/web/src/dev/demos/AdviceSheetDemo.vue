<script setup lang="ts">
import { AdviceSheet, AdviceSheetStatus } from '@stamina/ui-advice-sheet';
import { Button } from '@stamina/ui-button';
import { computed, ref } from 'vue';

const QUESTIONS = [
  { id: 'why-meal', label: 'Why this meal?' },
  { id: 'swap-meal', label: 'What can I swap?' },
];
const ANSWER =
  'Chicken and rice give you steady energy and plenty of protein for the days you train. A grain you like, such as couscous, can take the place of rice.';

const open = ref(false);
const status = ref(AdviceSheetStatus.Idle);
const asked = ref<string | undefined>();
const answer = computed(() => (status.value === AdviceSheetStatus.Answered ? ANSWER : undefined));

function ask(id: string) {
  asked.value = QUESTIONS.find((question) => question.id === id)?.label;
  // The demo answers at once; the real screen waits for the server.
  status.value = AdviceSheetStatus.Answered;
}
</script>

<template>
  <Button @click="open = true">Ask for advice</Button>
  <AdviceSheet
    v-model:open="open"
    title="Ask for advice"
    close-label="Close"
    about-label="About"
    topic="Lunch · chicken and rice"
    :questions="QUESTIONS"
    questions-label="Ask one of these"
    :status="status"
    :asked="asked"
    :answer="answer"
    loading-text="Thinking…"
    unavailable-text="Advice is not available right now."
    ask-another-label="Ask another"
    @ask="ask"
    @ask-another="status = AdviceSheetStatus.Idle"
  />
</template>
