<script setup lang="ts">
import { AdviceTopicKind } from '@stamina/contracts';
import { Button, ButtonVariant } from '@stamina/ui-button';
import { useI18n } from 'vue-i18n';
import { useRouter } from 'vue-router';
import { AdviceButton } from '../../advice/index.ts';
import { EVENT_PREP_REVIEWED } from '@stamina/domain';
import { ref } from 'vue';
import { useCancelEvent } from '../composables/useCancelEvent.ts';
import { canPrepareFor } from '../utils/can-prepare-for.ts';
import EventPrepSheet from './EventPrepSheet.vue';
import type { EventListEmits, EventListProps } from '../types.ts';

defineProps<EventListProps>();
const emit = defineEmits<EventListEmits>();

const { t } = useI18n();
const router = useRouter();
/** The tournament whose Prepare sheet is open. */
const preparing = ref<string | undefined>();
const prepOpen = ref(false);
function prepare(id: string) {
  preparing.value = id;
  prepOpen.value = true;
}
const flow = useCancelEvent({
  onNavigate: (path) => void router.replace(path),
  onChanged: () => emit('changed'),
});
</script>

<template>
  <ul v-if="events.length > 0" class="flex flex-col gap-2" data-testid="event-list">
    <li
      v-for="event in events"
      :key="event.id"
      class="flex items-center justify-between gap-2"
      data-testid="event-row"
    >
      <span class="text-base text-text">{{ t(`calendarEvent.kind.${event.kind}`) }}</span>
      <AdviceButton
        :topic="{ kind: AdviceTopicKind.Event, activityId: event.id }"
        :label="t(`calendarEvent.kind.${event.kind}`)"
        @changed="emit('changed')"
      />
      <Button
        v-if="canPrepareFor(event.kind, EVENT_PREP_REVIEWED)"
        :variant="ButtonVariant.Secondary"
        data-testid="event-prepare"
        @click="prepare(event.id)"
      >
        {{ t('eventPrep.prepare') }}
      </Button>
      <Button
        :variant="ButtonVariant.Secondary"
        :disabled="flow.busyId.value !== undefined"
        :aria-label="
          t('calendarEvent.list.cancelLabel', { event: t(`calendarEvent.kind.${event.kind}`) })
        "
        data-testid="event-cancel"
        @click="flow.cancel(event.id)"
      >
        {{ t('calendarEvent.list.cancel') }}
      </Button>
    </li>
    <EventPrepSheet
      v-if="preparing"
      v-model:open="prepOpen"
      :activity-id="preparing"
      @changed="emit('changed')"
    />
    <li v-if="flow.messageKey.value" role="alert" class="text-sm text-danger">
      {{ t(flow.messageKey.value) }}
    </li>
  </ul>
</template>
