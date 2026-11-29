<script setup lang="ts">
import { TrainingStyle } from '@stamina/domain';
import { Button, ButtonType, ButtonVariant } from '@stamina/ui-button';
import { Card, CardElement } from '@stamina/ui-card';
import { Select } from '@stamina/ui-select';
import { computed, onMounted, useId } from 'vue';
import { useI18n } from 'vue-i18n';
import { RouterLink, useRouter } from 'vue-router';
import { RoutePath } from '../../../enums/route-path.ts';
import { useTrainingStyle } from '../composables/useTrainingStyle.ts';
import { TrainingStyleStatus } from '../enums/training-style-status.ts';
import { toStyleOptions } from '../utils/to-style-options.ts';

const { t } = useI18n();
const router = useRouter();
const headingId = useId();
const flow = useTrainingStyle({ onNavigate: (path) => void router.replace(path) });
const { status, messageKey, saving, editable } = flow;

const options = computed(() =>
  toStyleOptions(
    (style: TrainingStyle) => t(`settings.style.styles.${style}`),
    t('settings.style.none'),
  ),
);
const choice = computed({
  get: () => flow.choice.value,
  set: (value: string) => flow.choose(value),
});

onMounted(flow.load);
</script>

<template>
  <section class="flex flex-col gap-4">
    <h1 :id="headingId" class="text-xl font-semibold">{{ t('settings.style.title') }}</h1>
    <p class="text-base text-text-muted">{{ t('settings.style.intro') }}</p>
    <p
      v-if="status === TrainingStyleStatus.Loading"
      role="status"
      class="text-base text-text-muted"
      data-testid="style-loading"
    >
      {{ t('settings.style.loading') }}
    </p>
    <div
      v-else-if="status === TrainingStyleStatus.LoadFailed"
      class="flex flex-col gap-2"
      data-testid="style-failed"
    >
      <p role="alert" class="text-base text-text">{{ t('settings.style.loadFailed') }}</p>
      <Button :variant="ButtonVariant.Secondary" @click="flow.load">
        {{ t('settings.style.retry') }}
      </Button>
    </div>
    <Card v-else-if="editable" :as="CardElement.Section" :labelled-by="headingId">
      <form class="flex flex-col gap-4" novalidate @submit.prevent="flow.save">
        <Select
          v-model="choice"
          :label="t('settings.style.label')"
          :placeholder="t('settings.style.none')"
          :hint="t('settings.style.hint')"
          :options="options"
          data-testid="style-select"
        />
        <p v-if="messageKey" role="alert" class="text-base text-text" data-testid="style-message">
          {{ t(messageKey) }}
        </p>
        <p
          v-else-if="status === TrainingStyleStatus.Saved"
          role="status"
          class="text-base text-text"
          data-testid="style-saved"
        >
          {{ t('settings.style.saved') }}
        </p>
        <Button :type="ButtonType.Submit" :disabled="saving" data-testid="style-save">
          {{ t('settings.style.save') }}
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
