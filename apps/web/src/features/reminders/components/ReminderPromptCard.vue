<script setup lang="ts">
import { Button, ButtonVariant } from '@stamina/ui-button';
import { Card, CardElement } from '@stamina/ui-card';
import { useId } from 'vue';
import { useI18n } from 'vue-i18n';
import type { ReminderPromptCardEmits, ReminderPromptCardProps } from '../types.ts';

defineProps<ReminderPromptCardProps>();
const emit = defineEmits<ReminderPromptCardEmits>();

const { t } = useI18n();
const headingId = useId();
</script>

<template>
  <Card :as="CardElement.Section" :labelled-by="headingId" data-testid="reminder-prompt">
    <div class="flex flex-col gap-3">
      <h2 :id="headingId" class="text-xl font-semibold">{{ t('reminders.prompt.title') }}</h2>
      <template v-if="done">
        <p v-if="messageKey" role="status" class="text-base text-text" data-testid="prompt-done">
          {{ t(messageKey, { time }) }}
        </p>
      </template>
      <template v-else-if="asking">
        <p class="text-base text-text">{{ t('reminders.prompt.body') }}</p>
        <p v-if="messageKey && isError" role="alert" class="text-base text-text">
          {{ t(messageKey) }}
        </p>
        <div class="flex flex-col gap-2 sm:flex-row">
          <Button :disabled="saving" data-testid="prompt-yes" @click="emit('accept')">
            {{ t('reminders.prompt.yes', { time }) }}
          </Button>
          <Button
            :variant="ButtonVariant.Secondary"
            :disabled="saving"
            data-testid="prompt-no"
            @click="emit('dismiss')"
          >
            {{ t('reminders.prompt.no') }}
          </Button>
        </div>
      </template>
    </div>
  </Card>
</template>
