<script setup lang="ts">
import { FEEDBACK_MESSAGE_MAX_LENGTH } from '@stamina/domain';
import { Button, ButtonVariant } from '@stamina/ui-button';
import { Sheet } from '@stamina/ui-sheet';
import { ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { useRouter } from 'vue-router';
import { useFeedback } from '../composables/useFeedback.ts';
import { FEEDBACK_ROWS } from '../config.ts';
import { FeedbackStatus } from '../enums/feedback-status.ts';
import FeedbackMessageField from './FeedbackMessageField.vue';

const { t } = useI18n();
const router = useRouter();
const open = ref(false);
const feedback = useFeedback({ onNavigate: (path) => void router.replace(path) });
const { message, status, messageKey, canSend, sending, done } = feedback;

watch(open, (isOpen) => {
  if (isOpen) feedback.reset();
});
</script>

<template>
  <div>
    <Button :variant="ButtonVariant.Ghost" data-testid="feedback-open" @click="open = true">
      {{ t('feedback.open') }}
    </Button>
    <Sheet v-model:open="open" :title="t('feedback.title')" :close-label="t('feedback.close')">
      <div class="flex flex-col gap-4 pb-4" data-testid="feedback-sheet">
        <p
          v-if="done && messageKey"
          role="status"
          class="text-base text-text"
          data-testid="feedback-done"
        >
          {{ t(messageKey) }}
        </p>
        <div v-else class="flex flex-col gap-4">
          <p class="text-base text-text-muted">{{ t('feedback.intro') }}</p>
          <FeedbackMessageField
            v-model="message"
            :label="t('feedback.message.label')"
            :hint="t('feedback.message.hint', { max: FEEDBACK_MESSAGE_MAX_LENGTH })"
            :maxlength="FEEDBACK_MESSAGE_MAX_LENGTH"
            :rows="FEEDBACK_ROWS"
            :disabled="sending"
          />
          <p
            v-if="status === FeedbackStatus.Failed && messageKey"
            role="alert"
            class="text-base text-text"
            data-testid="feedback-error"
          >
            {{ t(messageKey) }}
          </p>
        </div>
      </div>
      <template #footer>
        <Button v-if="done" data-testid="feedback-close" @click="open = false">
          {{ t('feedback.done') }}
        </Button>
        <template v-else>
          <Button
            :variant="ButtonVariant.Secondary"
            data-testid="feedback-cancel"
            @click="open = false"
          >
            {{ t('feedback.cancel') }}
          </Button>
          <Button :disabled="!canSend" data-testid="feedback-send" @click="feedback.send">
            {{ sending ? t('feedback.sending') : t('feedback.send') }}
          </Button>
        </template>
      </template>
    </Sheet>
  </div>
</template>
