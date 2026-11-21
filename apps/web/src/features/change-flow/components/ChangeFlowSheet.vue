<script setup lang="ts">
import { ChangeScope, IdeaOutcome } from '@stamina/domain';
import { Button, ButtonType, ButtonVariant } from '@stamina/ui-button';
import { ChipGroup, ChipGroupLayout } from '@stamina/ui-chip-group';
import { Sheet } from '@stamina/ui-sheet';
import { TextField } from '@stamina/ui-text-field';
import { computed, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { useRouter } from 'vue-router';
import { useChangeFlow } from '../composables/useChangeFlow.ts';
import { ChangeFlowStatus } from '../enums/change-flow-status.ts';
import type { ChangeFlowSheetEmits, ChangeFlowSheetProps } from '../types.ts';

const props = defineProps<ChangeFlowSheetProps>();
const emit = defineEmits<ChangeFlowSheetEmits>();
const open = defineModel<boolean>('open', { required: true });

const { t } = useI18n();
const router = useRouter();
const flow = useChangeFlow({
  adaptationId: () => (open.value ? props.adaptationId : undefined),
  onNavigate: (path) => void router.replace(path),
});
const { status, scope, notice, reading, selectedId } = flow;

const scopeOptions = computed(() =>
  flow.scopes.value.map((value) => ({ value, label: t(`changeFlow.scope.${value}`) })),
);
const optionChoices = computed(() =>
  flow.visible.value.map(({ id, change }) => ({ value: id, label: props.optionLabel(change) })),
);

watch(
  open,
  (isOpen) => {
    if (isOpen) void flow.load();
  },
  { immediate: true },
);

function pickScope(value: unknown) {
  if (value === ChangeScope.Day || value === ChangeScope.Week) flow.chooseScope(value);
}
function pickOption(value: unknown) {
  if (typeof value === 'string') flow.select(value);
}
async function readIdea() {
  if ((await flow.submitIdea()) === IdeaOutcome.Keep) emit('keep');
}
function confirm() {
  if (selectedId.value !== undefined) emit('choose', selectedId.value);
}
</script>

<template>
  <Sheet v-model:open="open" :title="t('changeFlow.title')" :close-label="t('changeFlow.close')">
    <div class="flex flex-col gap-4 pb-4" data-testid="change-flow">
      <p
        v-if="status === ChangeFlowStatus.Loading"
        role="status"
        class="text-base text-text-muted"
        data-testid="change-flow-loading"
      >
        {{ t('changeFlow.loading') }}
      </p>
      <div
        v-else-if="status === ChangeFlowStatus.Failed"
        class="flex flex-col gap-2"
        data-testid="change-flow-failed"
      >
        <p role="alert" class="text-base text-text">{{ t('changeFlow.loadFailed') }}</p>
        <Button :variant="ButtonVariant.Secondary" @click="flow.load">
          {{ t('changeFlow.retry') }}
        </Button>
      </div>
      <p
        v-else-if="status === ChangeFlowStatus.NoOptions"
        class="text-base text-text"
        data-testid="change-flow-none"
      >
        {{ t('changeFlow.none') }}
      </p>
      <template v-else>
        <ChipGroup
          v-if="scopeOptions.length > 0"
          :model-value="scope ?? null"
          :options="scopeOptions"
          :label="t('changeFlow.scope.question')"
          @update:model-value="pickScope"
        />
        <ChipGroup
          v-if="scope !== undefined"
          :model-value="selectedId ?? null"
          :options="optionChoices"
          :label="t('changeFlow.options')"
          :layout="ChipGroupLayout.Cards"
          @update:model-value="pickOption"
        />
        <form class="flex flex-col gap-2" novalidate @submit.prevent="readIdea">
          <TextField
            v-model="flow.text.value"
            :label="t('changeFlow.idea.label')"
            :hint="t('changeFlow.idea.hint')"
            :maxlength="200"
            autocomplete="off"
            data-testid="change-flow-idea"
          />
          <Button
            :type="ButtonType.Submit"
            :variant="ButtonVariant.Secondary"
            :disabled="reading"
            data-testid="change-flow-read"
          >
            {{ t('changeFlow.idea.read') }}
          </Button>
        </form>
        <p v-if="notice" role="status" class="text-base text-text" data-testid="change-flow-notice">
          {{ t(notice) }}
        </p>
      </template>
    </div>
    <template #footer>
      <Button
        :disabled="selectedId === undefined"
        data-testid="change-flow-confirm"
        @click="confirm"
      >
        {{ t('changeFlow.confirm') }}
      </Button>
      <Button
        :variant="ButtonVariant.Secondary"
        data-testid="change-flow-keep"
        @click="emit('keep')"
      >
        {{ t('changeFlow.keep') }}
      </Button>
    </template>
  </Sheet>
</template>
