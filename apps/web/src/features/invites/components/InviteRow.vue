<script setup lang="ts">
import { Button, ButtonVariant } from '@stamina/ui-button';
import { useI18n } from 'vue-i18n';
import type { InviteRowEmits, InviteRowProps } from '../types.ts';

defineProps<InviteRowProps>();
const emit = defineEmits<InviteRowEmits>();

const { t } = useI18n();
</script>

<template>
  <li class="flex flex-wrap items-center gap-2" data-testid="invite-row">
    <code
      class="min-w-0 flex-1 text-lg font-semibold tracking-wider"
      :class="invite.redeemed && 'text-text-muted line-through'"
      data-testid="invite-code"
    >
      {{ invite.code }}
    </code>
    <span
      v-if="invite.redeemed"
      class="text-sm font-medium text-text-muted"
      data-testid="invite-used"
    >
      {{ t('invites.used') }}
    </span>
    <template v-else>
      <Button :variant="ButtonVariant.Secondary" data-testid="invite-copy" @click="emit('copy')">
        {{ copied ? t('invites.copied') : t('invites.copy') }}
      </Button>
      <Button
        v-if="canShare"
        :variant="ButtonVariant.Secondary"
        data-testid="invite-share"
        @click="emit('share')"
      >
        {{ t('invites.share') }}
      </Button>
    </template>
  </li>
</template>
