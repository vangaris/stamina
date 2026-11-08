<script setup lang="ts">
import { Button, ButtonType, ButtonVariant } from '@stamina/ui-button';
import { Card, CardElement } from '@stamina/ui-card';
import { Checkbox } from '@stamina/ui-checkbox';
import { Select } from '@stamina/ui-select';
import { TextField, TextFieldInputmode, TextFieldType } from '@stamina/ui-text-field';
import { computed, onMounted, useId } from 'vue';
import { useI18n } from 'vue-i18n';
import { RouterLink, useRouter } from 'vue-router';
import { RoutePath } from '../../../enums/route-path.ts';
import { useReminderSettings } from '../composables/useReminderSettings.ts';
import { EMAIL_AUTOCOMPLETE } from '../config.ts';
import { ReminderMessageKey } from '../enums/reminder-message-key.ts';
import { ReminderStatus } from '../enums/reminder-status.ts';
import ReminderNotifications from './ReminderNotifications.vue';

const { t } = useI18n();
const router = useRouter();
const headingId = useId();
const reminders = useReminderSettings({ onNavigate: (path) => void router.replace(path) });
const { status, enabled, time, email, messageKey, isError } = reminders;

const timeOptions = computed(() => reminders.times.map((value) => ({ value, label: value })));
const emailError = computed(() =>
  messageKey.value === ReminderMessageKey.EmailInvalid ? t(messageKey.value) : undefined,
);

onMounted(reminders.load);
</script>

<template>
  <section class="flex flex-col gap-4">
    <h1 :id="headingId" class="text-xl font-semibold">{{ t('reminders.title') }}</h1>
    <p class="text-base text-text-muted">{{ t('reminders.intro') }}</p>
    <p
      v-if="status === ReminderStatus.Loading"
      role="status"
      class="text-base text-text-muted"
      data-testid="reminders-loading"
    >
      {{ t('reminders.loading') }}
    </p>
    <div
      v-else-if="status === ReminderStatus.LoadFailed"
      class="flex flex-col gap-2"
      data-testid="reminders-failed"
    >
      <p role="alert" class="text-base text-text">{{ t('reminders.loadFailed') }}</p>
      <Button :variant="ButtonVariant.Secondary" @click="reminders.load">
        {{ t('reminders.retry') }}
      </Button>
    </div>
    <Card v-else :as="CardElement.Section" :labelled-by="headingId" data-testid="reminders-form">
      <form class="flex flex-col gap-4" novalidate @submit.prevent="reminders.save">
        <Checkbox v-model="enabled">{{ t('reminders.enabled') }}</Checkbox>
        <Select
          v-model="time"
          :label="t('reminders.time.label')"
          :placeholder="t('reminders.time.placeholder')"
          :hint="t('reminders.time.hint', { timeZone: reminders.timeZone })"
          :options="timeOptions"
        />
        <ReminderNotifications
          :subscribed="reminders.pushSubscribed.value"
          :can-turn-on="reminders.canTurnOnNotifications.value"
          :busy="reminders.pushBusy.value"
          :status-key="reminders.pushStatusKey.value"
          @turn-on="reminders.turnOnNotifications"
          @turn-off="reminders.turnOffNotifications"
        />
        <TextField
          v-model="email"
          :label="t('reminders.email.label')"
          :hint="t('reminders.email.hint')"
          :error="emailError"
          :type="TextFieldType.Email"
          :inputmode="TextFieldInputmode.Email"
          :autocomplete="EMAIL_AUTOCOMPLETE"
        />
        <p
          v-if="messageKey && !emailError && isError"
          role="alert"
          class="text-base text-text"
          data-testid="reminders-message"
        >
          {{ t(messageKey) }}
        </p>
        <p
          v-else-if="messageKey && !emailError"
          role="status"
          class="text-base text-text"
          data-testid="reminders-message"
        >
          {{ t(messageKey) }}
        </p>
        <Button
          block
          :type="ButtonType.Submit"
          :disabled="reminders.saving.value"
          data-testid="reminders-save"
        >
          {{ t('reminders.save') }}
        </Button>
      </form>
    </Card>
    <RouterLink
      :to="RoutePath.Settings"
      class="inline-block text-base font-medium text-accent underline"
    >
      {{ t('settings.back') }}
    </RouterLink>
  </section>
</template>
