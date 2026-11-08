<script setup lang="ts">
import { Button, ButtonVariant } from '@stamina/ui-button';
import { useId } from 'vue';
import { useI18n } from 'vue-i18n';
import type { ReminderNotificationsEmits, ReminderNotificationsProps } from '../types.ts';

defineProps<ReminderNotificationsProps>();
const emit = defineEmits<ReminderNotificationsEmits>();

const { t } = useI18n();
const headingId = useId();
</script>

<template>
  <section
    :aria-labelledby="headingId"
    class="flex flex-col gap-2"
    data-testid="reminder-notifications"
  >
    <h2 :id="headingId" class="text-base font-semibold">
      {{ t('reminders.notifications.title') }}
    </h2>
    <template v-if="subscribed">
      <p class="text-base text-text" data-testid="notifications-on">
        {{ t('reminders.notifications.enabledHere') }}
      </p>
      <Button
        :variant="ButtonVariant.Secondary"
        :disabled="busy"
        data-testid="notifications-turn-off"
        @click="emit('turn-off')"
      >
        {{ t('reminders.notifications.turnOff') }}
      </Button>
    </template>
    <template v-else-if="canTurnOn">
      <p v-if="onOtherDevice" class="text-base text-text" data-testid="notifications-other-device">
        {{ t('reminders.notifications.otherDevice') }}
      </p>
      <Button
        :variant="ButtonVariant.Secondary"
        :disabled="busy"
        data-testid="notifications-turn-on"
        @click="emit('turn-on')"
      >
        {{ t('reminders.notifications.turnOn') }}
      </Button>
    </template>
    <p v-else-if="statusKey" class="text-base text-text-muted" data-testid="notifications-status">
      {{ t(statusKey) }}
    </p>
  </section>
</template>
