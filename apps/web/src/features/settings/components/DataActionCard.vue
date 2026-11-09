<script setup lang="ts">
import { Card, CardElement } from '@stamina/ui-card';
import { useId } from 'vue';
import type { DataActionCardProps } from '../types.ts';

defineProps<DataActionCardProps>();

const headingId = useId();
</script>

<template>
  <Card :as="CardElement.Section" :labelled-by="headingId">
    <div class="flex flex-col gap-3">
      <h2 :id="headingId" class="text-base font-semibold">{{ title }}</h2>
      <p class="text-base text-text-muted">{{ body }}</p>
      <slot />
    </div>
  </Card>
</template>
