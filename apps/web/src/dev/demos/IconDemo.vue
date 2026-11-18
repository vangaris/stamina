<script setup lang="ts">
import { Icon, IconName } from '@stamina/ui-icon';

const names = Object.values(IconName);
</script>

<template>
  <ul class="flex flex-wrap gap-4">
    <li v-for="name in names" :key="name" class="flex w-16 flex-col items-center gap-1">
      <Icon :name="name" class="text-text" />
      <span class="text-xs text-text-muted">{{ name }}</span>
    </li>
  </ul>
</template>
