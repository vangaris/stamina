<script setup lang="ts">
import { TextArea } from '@stamina/ui-textarea';
import { ref } from 'vue';

const note = ref('');
const suggestion = ref('A rest timer between sets would help.');
const locked = ref('Sent. Thank you!');
</script>

<template>
  <form class="flex max-w-md flex-col gap-4" @submit.prevent>
    <TextArea v-model="note" label="Anything we could do better?" :rows="3" />
    <TextArea
      v-model="suggestion"
      label="What should we build next?"
      hint="Up to 2000 characters"
      :maxlength="2000"
      :rows="5"
    />
    <TextArea v-model="locked" label="Disabled box" disabled />
  </form>
</template>
