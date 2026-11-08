<script setup lang="ts">
import { onMounted } from 'vue';
import { useRouter } from 'vue-router';
import { useReminderPrompt } from '../composables/useReminderPrompt.ts';
import ReminderPromptCard from './ReminderPromptCard.vue';

const router = useRouter();
const prompt = useReminderPrompt({ onNavigate: (path) => void router.replace(path) });
const { asking, saving, done, messageKey, isError } = prompt;

onMounted(prompt.load);
</script>

<template>
  <ReminderPromptCard
    v-if="asking || done"
    :asking="asking"
    :saving="saving"
    :done="done"
    :time="prompt.time"
    :message-key="messageKey"
    :is-error="isError"
    @accept="prompt.accept"
    @dismiss="prompt.dismiss"
  />
</template>
