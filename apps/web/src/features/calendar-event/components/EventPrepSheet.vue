<script setup lang="ts">
import { Locale } from '@stamina/i18n';
import { Button, ButtonVariant } from '@stamina/ui-button';
import { Sheet } from '@stamina/ui-sheet';
import { watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { useRouter } from 'vue-router';
import { useEventPrep } from '../composables/useEventPrep.ts';
import { EventPrepStatus } from '../enums/event-prep-status.ts';
import type { EventPrepSheetEmits, EventPrepSheetProps } from '../types.ts';
import { formatPrepDay } from '../utils/format-prep-day.ts';

const props = defineProps<EventPrepSheetProps>();
const emit = defineEmits<EventPrepSheetEmits>();
const open = defineModel<boolean>('open', { required: true });

const { t, locale } = useI18n();
const router = useRouter();
const flow = useEventPrep({
  onNavigate: (path) => void router.replace(path),
  onChanged: () => emit('changed'),
});
const { status, draft, failed } = flow;

const day = (date: string) =>
  formatPrepDay(date, locale.value === Locale.El ? Locale.El : Locale.En);

watch(
  open,
  (isOpen) => {
    if (isOpen) void flow.load(props.activityId);
  },
  { immediate: true },
);
</script>

<template>
  <Sheet v-model:open="open" :title="t('eventPrep.title')" :close-label="t('eventPrep.close')">
    <div class="flex flex-col gap-4 pb-4" data-testid="event-prep">
      <p class="text-base text-text-muted">{{ t('eventPrep.intro') }}</p>
      <p
        v-if="status === EventPrepStatus.Loading"
        role="status"
        class="text-base text-text-muted"
        data-testid="event-prep-loading"
      >
        {{ t('eventPrep.loading') }}
      </p>
      <div
        v-else-if="status === EventPrepStatus.LoadFailed"
        class="flex flex-col gap-2"
        data-testid="event-prep-load-failed"
      >
        <p role="alert" class="text-base text-text">{{ t('eventPrep.loadFailed') }}</p>
        <Button :variant="ButtonVariant.Secondary" @click="flow.load(props.activityId)">
          {{ t('eventPrep.retry') }}
        </Button>
      </div>
      <template v-else>
        <p v-if="draft?.refusal" class="text-base text-text" data-testid="event-prep-refusal">
          {{ t(`eventPrep.refusal.${draft.refusal}`) }}
        </p>
        <ul
          v-else-if="draft && status !== EventPrepStatus.Undone"
          class="flex flex-col gap-2"
          data-testid="event-prep-changes"
        >
          <li
            v-for="change in draft.changes"
            :key="change.sessionId"
            class="text-base text-text"
            data-testid="event-prep-change"
          >
            {{
              t(`eventPrep.change.${change.kind}`, {
                day: day(change.date),
                before: change.setsBefore,
                after: change.setsAfter,
              })
            }}
          </li>
        </ul>
        <p
          v-if="status === EventPrepStatus.Accepted"
          role="status"
          class="text-base font-semibold text-text"
          data-testid="event-prep-accepted"
        >
          {{ t('eventPrep.accepted') }}
        </p>
        <p
          v-if="status === EventPrepStatus.Undone"
          role="status"
          class="text-base font-semibold text-text"
          data-testid="event-prep-undone"
        >
          {{ t('eventPrep.undone') }}
        </p>
        <p v-if="failed" role="alert" class="text-base text-text" data-testid="event-prep-failed">
          {{ t('eventPrep.failed') }}
        </p>
      </template>
    </div>
    <template #footer>
      <Button
        v-if="status === EventPrepStatus.Accepted"
        :variant="ButtonVariant.Secondary"
        data-testid="event-prep-undo"
        @click="flow.undo"
      >
        {{ t('eventPrep.undo') }}
      </Button>
      <Button
        v-else-if="status !== EventPrepStatus.Undone"
        :disabled="
          status !== EventPrepStatus.Ready || draft?.refusal !== null || !draft?.changes.length
        "
        data-testid="event-prep-accept"
        @click="flow.accept(props.activityId)"
      >
        {{ t('eventPrep.accept') }}
      </Button>
      <Button
        :variant="ButtonVariant.Secondary"
        data-testid="event-prep-close"
        @click="open = false"
      >
        {{ status === EventPrepStatus.Accepted ? t('eventPrep.done') : t('eventPrep.notNow') }}
      </Button>
    </template>
  </Sheet>
</template>
