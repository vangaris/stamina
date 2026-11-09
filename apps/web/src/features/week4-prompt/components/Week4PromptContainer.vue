<script setup lang="ts">
import { FEEDBACK_MESSAGE_MAX_LENGTH, MONTHLY_PRICE_EUR } from '@stamina/domain';
import { Button, ButtonVariant } from '@stamina/ui-button';
import { Card, CardElement } from '@stamina/ui-card';
import { ChipGroup } from '@stamina/ui-chip-group';
import { computed, onMounted, useId } from 'vue';
import { useI18n } from 'vue-i18n';
import { useRouter } from 'vue-router';
import { FeedbackMessageField } from '../../feedback/index.ts';
import { pickedOne } from '../../onboarding/index.ts';
import { useWeek4Prompt } from '../composables/useWeek4Prompt.ts';
import { NOTE_ROWS, NPS_SCORES, PAY_ANSWERS } from '../config.ts';
import { PayAnswer } from '../enums/pay-answer.ts';
import { Week4Status } from '../enums/week4-status.ts';

const { t } = useI18n();
const router = useRouter();
const headingId = useId();
const prompt = useWeek4Prompt({ onNavigate: (path) => void router.replace(path) });
const { status, pay, nps, note, errorKey, asking, sending, canSend } = prompt;

const payOptions = computed(() =>
  PAY_ANSWERS.map((value) => ({
    value,
    label: t(value === PayAnswer.Yes ? 'week4.pay.yes' : 'week4.pay.no'),
  })),
);
const npsOptions = NPS_SCORES.map((score) => ({ value: score, label: String(score) }));

onMounted(prompt.load);
</script>

<template>
  <Card
    v-if="asking || status === Week4Status.Answered"
    :as="CardElement.Section"
    :labelled-by="headingId"
    data-testid="week4-prompt"
  >
    <div class="flex flex-col gap-4">
      <h2 :id="headingId" class="text-xl font-semibold">{{ t('week4.title') }}</h2>
      <p
        v-if="status === Week4Status.Answered"
        role="status"
        class="text-base text-text"
        data-testid="week4-thanks"
      >
        {{ t('week4.thanks') }}
      </p>
      <template v-else>
        <p class="text-base text-text-muted">{{ t('week4.intro') }}</p>
        <ChipGroup
          :model-value="pay ?? null"
          :options="payOptions"
          :label="t('week4.pay.question', { price: MONTHLY_PRICE_EUR })"
          data-testid="week4-pay"
          @update:model-value="pay = pickedOne($event, PAY_ANSWERS)"
        />
        <div class="flex flex-col gap-1">
          <ChipGroup
            :model-value="nps ?? null"
            :options="npsOptions"
            :label="t('week4.nps.question')"
            data-testid="week4-nps"
            @update:model-value="nps = pickedOne($event, NPS_SCORES)"
          />
          <p class="flex justify-between text-sm text-text-muted">
            <span>{{ t('week4.nps.low') }}</span>
            <span>{{ t('week4.nps.high') }}</span>
          </p>
        </div>
        <FeedbackMessageField
          v-model="note"
          :label="t('week4.note.label')"
          :maxlength="FEEDBACK_MESSAGE_MAX_LENGTH"
          :rows="NOTE_ROWS"
          :disabled="sending"
        />
        <p v-if="errorKey" role="alert" class="text-base text-text" data-testid="week4-error">
          {{ t(errorKey) }}
        </p>
        <div class="flex flex-col gap-2 sm:flex-row">
          <Button :disabled="!canSend" data-testid="week4-send" @click="prompt.send">
            {{ sending ? t('week4.sending') : t('week4.send') }}
          </Button>
          <Button
            :variant="ButtonVariant.Secondary"
            :disabled="sending"
            data-testid="week4-later"
            @click="prompt.dismiss"
          >
            {{ t('week4.later') }}
          </Button>
        </div>
      </template>
    </div>
  </Card>
</template>
