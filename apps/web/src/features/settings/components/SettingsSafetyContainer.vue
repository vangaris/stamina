<script setup lang="ts">
import { Card, CardElement } from '@stamina/ui-card';
import { useId } from 'vue';
import { useI18n } from 'vue-i18n';
import { RouterLink } from 'vue-router';
import { RoutePath } from '../../../enums/route-path.ts';
import { RedsCard } from '../../safety/index.ts';
import { EMERGENCY_NUMBERS } from '../config.ts';

const { t } = useI18n();
const disclaimerId = useId();
const emergencyId = useId();
</script>

<template>
  <section class="flex flex-col gap-4">
    <h1 class="text-xl font-semibold">{{ t('settings.safety.title') }}</h1>
    <p class="text-base text-text-muted">{{ t('settings.safety.intro') }}</p>
    <Card :as="CardElement.Section" :labelled-by="disclaimerId" data-testid="safety-disclaimer">
      <div class="flex flex-col gap-3">
        <h2 :id="disclaimerId" class="text-base font-semibold">
          {{ t('settings.safety.disclaimer.title') }}
        </h2>
        <p class="text-base text-text">{{ t('consent.disclaimer.text') }}</p>
      </div>
    </Card>
    <RedsCard />
    <Card :as="CardElement.Section" :labelled-by="emergencyId" data-testid="safety-emergency">
      <div class="flex flex-col gap-3">
        <h2 :id="emergencyId" class="text-base font-semibold">
          {{ t('settings.safety.emergency.title') }}
        </h2>
        <p class="text-base text-text">{{ t('settings.safety.emergency.body') }}</p>
        <ul class="flex list-disc flex-col gap-1 pl-5 text-base text-text">
          <li>{{ t('settings.safety.emergency.eu', { number: EMERGENCY_NUMBERS.eu }) }}</li>
          <li>
            {{
              t('settings.safety.emergency.greece', { number: EMERGENCY_NUMBERS.greeceAmbulance })
            }}
          </li>
        </ul>
      </div>
    </Card>
    <RouterLink
      :to="RoutePath.Settings"
      class="inline-block text-base font-medium text-accent underline"
    >
      {{ t('settings.back') }}
    </RouterLink>
  </section>
</template>
