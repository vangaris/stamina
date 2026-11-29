<script setup lang="ts">
import type { SessionFocus } from '@stamina/domain';
import { Tag } from '@stamina/ui-tag';
import { useI18n } from 'vue-i18n';

defineProps<{ focus: SessionFocus }>();
const { t } = useI18n();
</script>

<template>
  <Tag data-testid="session-focus-tag">
    {{ t(`program.focus.${focus}`) }}
  </Tag>
</template>
