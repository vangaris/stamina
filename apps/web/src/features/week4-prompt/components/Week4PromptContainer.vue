<script setup lang="ts">
import { FEEDBACK_MESSAGE_MAX_LENGTH, MONTHLY_PRICE_EUR } from '@stamina/domain';
import { Button, ButtonVariant } from '@stamina/ui-button';
import { Card, CardElement } from '@stamina/ui-card';
import { ChipGroup } from '@stamina/ui-chip-group';
import { TextArea } from '@stamina/ui-textarea';
import { onMounted, useId } from 'vue';
import { useI18n } from 'vue-i18n';
import { useRouter } from 'vue-router';
import { useWeek4Options } from '../composables/useWeek4Options.ts';
import { useWeek4Prompt } from '../composables/useWeek4Prompt.ts';
import { NOTE_ROWS } from '../config.ts';
import { Week4MessageKey } from '../enums/week4-message-key.ts';

const { t } = useI18n();
const router = useRouter();
const headingId = useId();
const prompt = useWeek4Prompt({ onNavigate: (path) => void router.replace(path) });
const { pay, nps, note, errorKey, visible, answered, sending, canSend } = prompt;
const { payOptions, npsOptions } = useWeek4Options();

onMounted(prompt.load);
</script>

<template>
  <Card
    v-if="visible"
    :as="CardElement.Section"
    :labelled-by="headingId"
    data-testid="week4-prompt"
  >
    <div class="flex flex-col gap-4">
      <h2 :id="headingId" class="text-xl font-semibold">{{ t('week4.title') }}</h2>
      <p v-if="answered" role="status" class="text-base text-text" data-testid="week4-thanks">
        {{ t(Week4MessageKey.Thanks) }}
      </p>
      <template v-else>
        <p class="text-base text-text-muted">{{ t('week4.intro') }}</p>
        <ChipGroup
          :model-value="pay ?? null"
          :options="payOptions"
          :label="t('week4.pay.question', { price: MONTHLY_PRICE_EUR })"
          data-testid="week4-pay"
          @update:model-value="prompt.pickPay"
        />
        <div class="flex flex-col gap-1">
          <ChipGroup
            :model-value="nps ?? null"
            :options="npsOptions"
            :label="t('week4.nps.question')"
            data-testid="week4-nps"
            @update:model-value="prompt.pickNps"
          />
          <p class="flex justify-between text-sm text-text-muted">
            <span>{{ t('week4.nps.low') }}</span>
            <span>{{ t('week4.nps.high') }}</span>
          </p>
        </div>
        <TextArea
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
