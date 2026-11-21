<script setup lang="ts">
import type { AdaptationChange } from '@stamina/contracts';
import type { Weekday } from '@stamina/domain';
import { Button, ButtonVariant } from '@stamina/ui-button';
import { Card } from '@stamina/ui-card';
import { SuggestionCard } from '@stamina/ui-suggestion-card';
import { onMounted, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { useRouter } from 'vue-router';
import { ChangeFlowSheet } from '../../change-flow/index.ts';
import { AdaptationCardState } from '../enums/adaptation-card-state.ts';
import { AdaptationMessageKey } from '../enums/adaptation-message-key.ts';
import { AdaptationTestId } from '../enums/adaptation-test-id.ts';
import { toChangeMessage } from '../utils/to-change-message.ts';
import { useAdaptations } from '../composables/useAdaptations.ts';
import type { AdaptationContainerProps } from '../types.ts';

const props = defineProps<AdaptationContainerProps>();
const { t } = useI18n();
const router = useRouter();
const adaptations = useAdaptations({
  onNavigate: (path) => void router.replace(path),
  weekdayLabel: (weekday) => t(`onboarding.weekdays.${weekday}`),
});
const { cards, noticeKey, lastChangeId, undoing } = adaptations;

/** The suggestion whose Change flow is open. */
const choosingId = ref<string | undefined>();
const sheetOpen = ref(false);
const weekdayLabel = (weekday: Weekday) => t(`onboarding.weekdays.${weekday}`);
const optionLabel = (change: AdaptationChange) => {
  const { key, params } = toChangeMessage(change, weekdayLabel);
  return t(key, params);
};

function choose(id: string) {
  choosingId.value = id;
  sheetOpen.value = true;
}
function chooseOption(optionId: string) {
  const id = choosingId.value;
  sheetOpen.value = false;
  if (id !== undefined) void adaptations.accept(id, optionId);
}
function keepPlan() {
  const id = choosingId.value;
  sheetOpen.value = false;
  if (id !== undefined) void adaptations.decline(id);
}

onMounted(adaptations.load);
watch(() => props.refreshKey, adaptations.load);
</script>

<template>
  <div v-if="cards.length > 0 || noticeKey || lastChangeId" class="flex flex-col gap-4">
    <p
      v-if="noticeKey"
      role="status"
      class="text-base text-text"
      :data-testid="AdaptationTestId.Notice"
    >
      {{ t(noticeKey) }}
    </p>
    <Card v-if="lastChangeId" :data-testid="AdaptationTestId.Changed">
      <div class="flex flex-col gap-3">
        <p class="text-base text-text">{{ t(AdaptationMessageKey.Changed) }}</p>
        <Button
          :variant="ButtonVariant.Secondary"
          :disabled="undoing"
          :data-testid="AdaptationTestId.Undo"
          @click="adaptations.undo"
        >
          {{ t(AdaptationMessageKey.Undo) }}
        </Button>
      </div>
    </Card>
    <div v-for="card in cards" :key="card.id" class="flex flex-col gap-2">
      <SuggestionCard
        :title="t(AdaptationMessageKey.Title)"
        :change="t(card.change.key, card.change.params)"
        :reason="t(card.reason.key, card.reason.params)"
        :accept-label="t(AdaptationMessageKey.Accept)"
        :decline-label="t(AdaptationMessageKey.Decline)"
        :busy="card.state === AdaptationCardState.Busy"
        :decided-note="
          card.state === AdaptationCardState.Queued ? t(AdaptationMessageKey.Queued) : undefined
        "
        :accept-test-id="AdaptationTestId.Accept"
        :decline-test-id="AdaptationTestId.Decline"
        :data-testid="AdaptationTestId.Card"
        @accept="adaptations.accept(card.id)"
        @decline="adaptations.decline(card.id)"
      />
      <Button
        v-if="card.canChoose && card.state === AdaptationCardState.Pending"
        :variant="ButtonVariant.Secondary"
        :data-testid="AdaptationTestId.Choose"
        @click="choose(card.id)"
      >
        {{ t(AdaptationMessageKey.Choose) }}
      </Button>
    </div>
    <ChangeFlowSheet
      v-if="choosingId"
      v-model:open="sheetOpen"
      :adaptation-id="choosingId"
      :option-label="optionLabel"
      @choose="chooseOption"
      @keep="keepPlan"
    />
  </div>
</template>
