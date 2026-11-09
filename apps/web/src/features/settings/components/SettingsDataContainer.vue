<script setup lang="ts">
import { computed, onMounted } from 'vue';
import { useI18n } from 'vue-i18n';
import { useRouter } from 'vue-router';
import { DeleteConfirm, SafetyGate, SafetyPhase } from '../../safety/index.ts';
import { useYourData } from '../composables/useYourData.ts';
import { YourDataView } from '../enums/your-data-view.ts';
import WithdrawConfirm from './WithdrawConfirm.vue';
import YourDataOverview from './YourDataOverview.vue';

const { t } = useI18n();
const router = useRouter();
const {
  phase,
  view,
  consentActive,
  overviewCopy,
  justWithdrew,
  errorKey,
  exported,
  busy,
  load,
  exportMyData,
  askToWithdraw,
  keepConsent,
  confirmWithdraw,
  askToDelete,
  keepData,
  confirmDelete,
  giveConsent,
} = useYourData({ onNavigate: (path) => void router.replace(path) });

const error = computed(() => (errorKey.value ? t(errorKey.value) : undefined));

onMounted(load);
</script>

<template>
  <template v-if="phase === SafetyPhase.Ready">
    <WithdrawConfirm
      v-if="view === YourDataView.ConfirmWithdraw"
      :busy="busy"
      :error="error"
      @confirm="confirmWithdraw"
      @cancel="keepConsent"
    />
    <DeleteConfirm
      v-else-if="view === YourDataView.ConfirmDelete"
      :busy="busy"
      :error-key="errorKey"
      @confirm="confirmDelete"
      @cancel="keepData"
    />
    <YourDataOverview
      v-else
      :consent-active="consentActive"
      :title-key="overviewCopy.titleKey"
      :intro-key="overviewCopy.introKey"
      :just-withdrew="justWithdrew"
      :exported="exported"
      :busy="busy"
      :error="error"
      @export="exportMyData"
      @withdraw="askToWithdraw"
      @delete="askToDelete"
      @give-consent="giveConsent"
    />
  </template>
  <SafetyGate v-else :phase="phase" @retry="load" />
</template>
