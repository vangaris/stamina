<script setup lang="ts">
import { Button, ButtonVariant } from '@stamina/ui-button';
import { useI18n } from 'vue-i18n';
import { RouterLink } from 'vue-router';
import { RoutePath } from '../../../enums/route-path.ts';
import { FieldError } from '../../onboarding/index.ts';
import type { YourDataOverviewEmits, YourDataOverviewProps } from '../types.ts';
import DataActionCard from './DataActionCard.vue';

defineProps<YourDataOverviewProps>();
const emit = defineEmits<YourDataOverviewEmits>();

const { t } = useI18n();
</script>

<template>
  <section class="flex flex-col gap-4">
    <h1 class="text-xl font-semibold">
      {{ t(consentActive ? 'settings.data.title' : 'settings.data.off.title') }}
    </h1>
    <p class="text-base text-text-muted">
      {{ t(consentActive ? 'settings.data.intro' : 'settings.data.off.body') }}
    </p>
    <p
      v-if="justWithdrew"
      role="status"
      class="text-base font-medium text-text"
      data-testid="data-withdrawn"
    >
      {{ t('settings.data.off.withdrawn') }}
    </p>
    <p v-if="!consentActive" class="text-base text-text">{{ t('settings.data.off.next') }}</p>
    <p
      v-if="exported"
      role="status"
      class="text-sm font-medium text-text"
      data-testid="data-exported"
    >
      {{ t('dataRights.exported') }}
    </p>
    <FieldError :message="error" />
    <DataActionCard :title="t('settings.data.export.title')" :body="t('settings.data.export.body')">
      <Button
        :variant="ButtonVariant.Secondary"
        :disabled="busy"
        block
        data-testid="data-export"
        @click="emit('export')"
      >
        {{ t('settings.data.export.action') }}
      </Button>
    </DataActionCard>
    <DataActionCard
      v-if="consentActive"
      :title="t('settings.data.withdraw.title')"
      :body="t('settings.data.withdraw.body')"
    >
      <Button
        :variant="ButtonVariant.Secondary"
        :disabled="busy"
        block
        data-testid="data-withdraw"
        @click="emit('withdraw')"
      >
        {{ t('settings.data.withdraw.action') }}
      </Button>
    </DataActionCard>
    <DataActionCard :title="t('settings.data.delete.title')" :body="t('settings.data.delete.body')">
      <Button
        :variant="ButtonVariant.Danger"
        :disabled="busy"
        block
        data-testid="data-delete"
        @click="emit('delete')"
      >
        {{ t('settings.data.delete.action') }}
      </Button>
    </DataActionCard>
    <Button
      v-if="!consentActive"
      :disabled="busy"
      block
      data-testid="data-give-consent"
      @click="emit('give-consent')"
    >
      {{ t('settings.data.off.consentAgain') }}
    </Button>
    <RouterLink
      v-else
      :to="RoutePath.Settings"
      class="inline-block text-base font-medium text-accent underline"
    >
      {{ t('settings.back') }}
    </RouterLink>
  </section>
</template>
