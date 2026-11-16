<script setup lang="ts">
import { useId } from 'vue';
import { useI18n } from 'vue-i18n';
import { RouterLink } from 'vue-router';
import type { SettingsGroupListProps } from '../types.ts';

defineProps<SettingsGroupListProps>();

const { t } = useI18n();
const headingId = useId();
</script>

<template>
  <section :aria-labelledby="headingId" class="flex flex-col gap-2">
    <h2 :id="headingId" class="text-sm font-semibold text-text-muted">
      {{ t(`settings.groups.${group}`) }}
    </h2>
    <ul class="flex flex-col divide-y divide-border rounded-md border border-border">
      <li v-for="{ entry, to } in entries" :key="entry">
        <RouterLink
          :to="to"
          :data-testid="`settings-${entry}-link`"
          class="flex min-h-11 items-center justify-between gap-3 px-3 py-2 text-base font-medium text-text"
        >
          {{ t(`settings.${entry}.link`) }}
          <span aria-hidden="true" class="text-text-muted">›</span>
        </RouterLink>
      </li>
    </ul>
  </section>
</template>
