<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import { SETTINGS_GROUPS } from '../config.ts';
import { toVisibleGroups } from '../utils/to-visible-groups.ts';
import { shouldShowInstallGuide } from '../../install-guide/index.ts';
import SettingsGroupList from './SettingsGroupList.vue';

const { t } = useI18n();
const groups = toVisibleGroups(SETTINGS_GROUPS, { showInstall: shouldShowInstallGuide(window) });
</script>

<template>
  <section class="flex flex-col gap-4">
    <h1 class="text-xl font-semibold">{{ t('settings.title') }}</h1>
    <SettingsGroupList
      v-for="{ group, entries } in groups"
      :key="group"
      :group="group"
      :entries="entries"
    />
  </section>
</template>
