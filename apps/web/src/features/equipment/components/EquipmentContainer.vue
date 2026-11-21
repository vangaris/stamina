<script setup lang="ts">
import { Equipment } from '@stamina/domain';
import { Button, ButtonType, ButtonVariant } from '@stamina/ui-button';
import { Card, CardElement } from '@stamina/ui-card';
import { ChipGroup } from '@stamina/ui-chip-group';
import { computed, onMounted, useId } from 'vue';
import { useI18n } from 'vue-i18n';
import { RouterLink, useRouter } from 'vue-router';
import { RoutePath } from '../../../enums/route-path.ts';
import { EQUIPMENT_CHOICES } from '../config.ts';
import { useEquipment } from '../composables/useEquipment.ts';
import { EquipmentStatus } from '../enums/equipment-status.ts';

const { t } = useI18n();
const router = useRouter();
const headingId = useId();
const flow = useEquipment({ onNavigate: (path) => void router.replace(path) });
const { status, selected, messageKey, saving, editable } = flow;

const options = computed(() =>
  EQUIPMENT_CHOICES.map((value) => ({ value, label: t(`settings.equipment.items.${value}`) })),
);

/** A multiple ChipGroup reports the whole list; each change is one item switched. */
function update(next: unknown) {
  if (!Array.isArray(next)) return;
  const items = next as Equipment[];
  for (const item of [
    ...items.filter((chosen) => !selected.value.includes(chosen)),
    ...selected.value.filter((chosen) => !items.includes(chosen)),
  ]) {
    flow.toggle(item);
  }
}

onMounted(flow.load);
</script>

<template>
  <section class="flex flex-col gap-4">
    <h1 :id="headingId" class="text-xl font-semibold">{{ t('settings.equipment.title') }}</h1>
    <p class="text-base text-text-muted">{{ t('settings.equipment.intro') }}</p>
    <p
      v-if="status === EquipmentStatus.Loading"
      role="status"
      class="text-base text-text-muted"
      data-testid="equipment-loading"
    >
      {{ t('settings.equipment.loading') }}
    </p>
    <div
      v-else-if="status === EquipmentStatus.LoadFailed"
      class="flex flex-col gap-2"
      data-testid="equipment-failed"
    >
      <p role="alert" class="text-base text-text">{{ t('settings.equipment.loadFailed') }}</p>
      <Button :variant="ButtonVariant.Secondary" @click="flow.load">
        {{ t('settings.equipment.retry') }}
      </Button>
    </div>
    <Card v-else-if="editable" :as="CardElement.Section" :labelled-by="headingId">
      <form class="flex flex-col gap-4" novalidate @submit.prevent="flow.save">
        <ChipGroup
          :model-value="selected"
          :options="options"
          multiple
          :label="t('settings.equipment.label')"
          @update:model-value="update"
        />
        <p
          v-if="messageKey"
          role="alert"
          class="text-base text-text"
          data-testid="equipment-message"
        >
          {{ t(messageKey) }}
        </p>
        <p
          v-else-if="status === EquipmentStatus.Saved"
          role="status"
          class="text-base text-text"
          data-testid="equipment-saved"
        >
          {{ t('settings.equipment.saved') }}
        </p>
        <Button :type="ButtonType.Submit" :disabled="saving" data-testid="equipment-save">
          {{ t('settings.equipment.save') }}
        </Button>
      </form>
    </Card>
    <RouterLink
      :to="RoutePath.Settings"
      class="inline-block text-base font-medium text-accent underline"
    >
      {{ t('settings.back') }}
    </RouterLink>
  </section>
</template>
