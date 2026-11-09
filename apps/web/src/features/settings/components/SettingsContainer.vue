<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import { RouterLink } from 'vue-router';
import { RoutePath } from '../../../enums/route-path.ts';

const { t } = useI18n();
</script>

<template>
  <section class="flex flex-col gap-4">
    <h1 class="text-xl font-semibold">{{ t('settings.title') }}</h1>
    <RouterLink
      :to="RoutePath.SettingsSafety"
      data-testid="settings-safety-link"
      class="inline-block text-base font-medium text-accent underline"
    >
      {{ t('settings.safety.link') }}
    </RouterLink>
    <RouterLink
      :to="RoutePath.SettingsData"
      data-testid="settings-data-link"
      class="inline-block text-base font-medium text-accent underline"
    >
      {{ t('settings.data.link') }}
    </RouterLink>
    <RouterLink
      :to="RoutePath.SettingsReminders"
      data-testid="settings-reminders-link"
      class="inline-block text-base font-medium text-accent underline"
    >
      {{ t('settings.reminders.link') }}
    </RouterLink>
    <RouterLink
      :to="RoutePath.SettingsInvites"
      data-testid="settings-invites-link"
      class="inline-block text-base font-medium text-accent underline"
    >
      {{ t('settings.invites.link') }}
    </RouterLink>
  </section>
</template>
