<script setup lang="ts">
import { BottomNav } from '@stamina/ui-bottom-nav';
import { IconName } from '@stamina/ui-icon';
import { ref } from 'vue';

const items = [
  { id: 'today', label: 'Today', href: '#today', icon: IconName.Today },
  { id: 'session', label: 'Session', href: '#session', icon: IconName.Session },
  { id: 'meals', label: 'Meals', href: '#meals', icon: IconName.Meals },
  { id: 'progress', label: 'Progress', href: '#progress', icon: IconName.Progress },
];
const activeId = ref('session');
</script>

<template>
  <BottomNav
    :items="items"
    :active-id="activeId"
    label="Demo navigation"
    class="overflow-hidden rounded-lg border"
    @select="activeId = $event"
  />
</template>
