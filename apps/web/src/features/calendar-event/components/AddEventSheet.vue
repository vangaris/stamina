<script setup lang="ts">
import { EventKind, MAX_PLAY_MINUTES, MIN_PLAY_MINUTES } from '@stamina/domain';
import { Button, ButtonType, ButtonVariant } from '@stamina/ui-button';
import { ChipGroup } from '@stamina/ui-chip-group';
import { Sheet } from '@stamina/ui-sheet';
import { Stepper } from '@stamina/ui-stepper';
import { TextField, TextFieldType } from '@stamina/ui-text-field';
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { useRouter } from 'vue-router';
import { toChangeMessage } from '../../adaptation/index.ts';
import { ChangeFlowSheet } from '../../change-flow/index.ts';
import { EVENT_KINDS, EVENT_MINUTES_STEP } from '../config.ts';
import { useAddEvent } from '../composables/useAddEvent.ts';
import type { AddEventSheetEmits } from '../types.ts';

const emit = defineEmits<AddEventSheetEmits>();

const { t } = useI18n();
const router = useRouter();
const flow = useAddEvent({
  onNavigate: (path) => void router.replace(path),
  onChanged: () => emit('changed'),
});
const { open, saving, messageKey, queued, kind, date, minutes, otherName } = flow;

const kindOptions = computed(() =>
  EVENT_KINDS.map((value) => ({ value, label: t(`calendarEvent.kind.${value}`) })),
);
const optionLabel = (change: Parameters<typeof toChangeMessage>[0]) => {
  const { key, params } = toChangeMessage(change, (weekday) => t(`onboarding.weekdays.${weekday}`));
  return t(key, params);
};

function pickKind(value: unknown) {
  if (EVENT_KINDS.includes(value as EventKind)) kind.value = value as EventKind;
}

defineExpose({ openSheet: flow.openSheet });
</script>

<template>
  <div>
    <Button :variant="ButtonVariant.Secondary" data-testid="event-open" @click="flow.openSheet">
      {{ t('calendarEvent.add') }}
    </Button>
    <p v-if="queued" role="status" class="mt-2 text-sm text-text-muted" data-testid="event-queued">
      {{ t('calendarEvent.queued') }}
    </p>
    <Sheet
      v-model:open="open"
      :title="t('calendarEvent.title')"
      :close-label="t('calendarEvent.close')"
    >
      <form
        class="flex flex-col gap-4 pb-4"
        novalidate
        data-testid="event-sheet"
        @submit.prevent="flow.save"
      >
        <ChipGroup
          :model-value="kind"
          :options="kindOptions"
          :label="t('calendarEvent.kindLabel')"
          @update:model-value="pickKind"
        />
        <TextField
          v-model="date"
          :type="TextFieldType.Date"
          :label="t('calendarEvent.date')"
          data-testid="event-date"
        />
        <Stepper
          v-model="minutes"
          :label="t('calendarEvent.minutes.label')"
          :decrement-label="t('calendarEvent.minutes.decrease')"
          :increment-label="t('calendarEvent.minutes.increase')"
          :unit="t('calendarEvent.minutes.unit', { count: minutes })"
          :min="MIN_PLAY_MINUTES"
          :max="MAX_PLAY_MINUTES"
          :step="EVENT_MINUTES_STEP"
        />
        <TextField
          v-if="kind === EventKind.Other"
          v-model="otherName"
          :label="t('calendarEvent.sport')"
          :maxlength="60"
          autocomplete="off"
          data-testid="event-sport"
        />
        <p v-if="messageKey" role="alert" class="text-sm text-danger" data-testid="event-error">
          {{ t(messageKey) }}
        </p>
        <Button :type="ButtonType.Submit" :disabled="saving" data-testid="event-save">
          {{ t('calendarEvent.save') }}
        </Button>
      </form>
    </Sheet>
    <ChangeFlowSheet
      v-if="flow.choosing.value"
      v-model:open="flow.choosingOpen.value"
      :adaptation-id="flow.choosing.value.id"
      :option-label="optionLabel"
      @choose="flow.choose"
      @keep="flow.keep"
    />
  </div>
</template>
