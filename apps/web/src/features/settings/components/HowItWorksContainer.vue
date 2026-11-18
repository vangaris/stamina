<script setup lang="ts">
import { Card, CardElement } from '@stamina/ui-card';
import { useId } from 'vue';
import { useI18n } from 'vue-i18n';
import { RouterLink } from 'vue-router';
import { RoutePath } from '../../../enums/route-path.ts';
import { HOW_SECTIONS } from '../config.ts';

const { t } = useI18n();
const headingId = useId();
// A section's heading is named by its own id, so each card is labelled by the heading inside it.
const idFor = (section: string) => `${headingId}-${section}`;
</script>

<template>
  <section class="flex flex-col gap-4" :aria-labelledby="headingId">
    <h1 :id="headingId" class="text-xl font-semibold">{{ t('settings.how.title') }}</h1>
    <p class="text-base text-text-muted">{{ t('settings.how.intro') }}</p>
    <Card
      v-for="section in HOW_SECTIONS"
      :key="section"
      :as="CardElement.Section"
      :labelled-by="idFor(section)"
      :data-testid="`how-${section}`"
    >
      <div class="flex flex-col gap-2">
        <h2 :id="idFor(section)" class="text-base font-semibold">
          {{ t(`settings.how.sections.${section}.title`) }}
        </h2>
        <p class="text-base text-text">{{ t(`settings.how.sections.${section}.body`) }}</p>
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
