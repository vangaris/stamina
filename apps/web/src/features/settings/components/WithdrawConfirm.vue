<script setup lang="ts">
import { Button, ButtonVariant } from '@stamina/ui-button';
import { useI18n } from 'vue-i18n';
import { FieldError } from '../../onboarding/index.ts';
import { ScreenFrame } from '../../safety/index.ts';
import type { WithdrawConfirmEmits, WithdrawConfirmProps } from '../types.ts';

defineProps<WithdrawConfirmProps>();
const emit = defineEmits<WithdrawConfirmEmits>();

const { t } = useI18n();
</script>

<template>
  <ScreenFrame :title="t('settings.data.withdrawConfirm.title')">
    <p class="text-base text-text">{{ t('settings.data.withdrawConfirm.body') }}</p>
    <FieldError :message="error" />
    <div class="flex flex-col gap-2">
      <Button
        :variant="ButtonVariant.Danger"
        :disabled="busy"
        block
        data-testid="data-withdraw-confirm"
        @click="emit('confirm')"
      >
        {{ t('settings.data.withdrawConfirm.confirm') }}
      </Button>
      <Button :variant="ButtonVariant.Secondary" :disabled="busy" block @click="emit('cancel')">
        {{ t('settings.data.withdrawConfirm.cancel') }}
      </Button>
    </div>
  </ScreenFrame>
</template>
