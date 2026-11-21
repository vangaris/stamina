import { AppError, AppErrorCode, getEquipment, saveEquipment } from '@stamina/app-core';
import type { Equipment } from '@stamina/domain';
import { computed, ref } from 'vue';
import { useMediator } from '../../../mediator.ts';
import { toMessageKey } from '../../../utils/to-message-key.ts';
import { EQUIPMENT_ERROR_KEYS, ROUTE_WHEN_SIGNED_OUT } from '../config.ts';
import { EquipmentMessageKey } from '../enums/equipment-message-key.ts';
import { EquipmentStatus } from '../enums/equipment-status.ts';
import type { UseEquipmentOptions } from '../types.ts';

const EDITABLE: readonly EquipmentStatus[] = [
  EquipmentStatus.Ready,
  EquipmentStatus.Saving,
  EquipmentStatus.Saved,
  EquipmentStatus.SaveFailed,
];

/**
 * The My equipment screen: the saved list (empty means "not said"), ticking and unticking, and
 * saving the whole list. New plans use it unless it is too thin to fill a Session, so the screen
 * says so. Nothing the person picks is logged.
 */
export function useEquipment(options: UseEquipmentOptions) {
  const mediator = options.mediator ?? useMediator();

  const status = ref(EquipmentStatus.Loading);
  const selected = ref<Equipment[]>([]);
  const messageKey = ref<EquipmentMessageKey | undefined>();

  const saving = computed(() => status.value === EquipmentStatus.Saving);
  const editable = computed(() => EDITABLE.includes(status.value));

  function leaveIfSignedOut(error: unknown): boolean {
    if (!(error instanceof AppError && error.code === AppErrorCode.Unauthorized)) return false;
    options.onNavigate(ROUTE_WHEN_SIGNED_OUT);
    return true;
  }

  async function load() {
    status.value = EquipmentStatus.Loading;
    try {
      selected.value = [...(await mediator.send(getEquipment())).equipment];
      status.value = EquipmentStatus.Ready;
    } catch (error) {
      if (leaveIfSignedOut(error)) return;
      status.value = EquipmentStatus.LoadFailed;
    }
  }

  function toggle(item: Equipment) {
    messageKey.value = undefined;
    if (status.value === EquipmentStatus.Saved) status.value = EquipmentStatus.Ready;
    selected.value = selected.value.includes(item)
      ? selected.value.filter((chosen) => chosen !== item)
      : [...selected.value, item];
  }

  async function save() {
    if (saving.value) return;
    messageKey.value = undefined;
    status.value = EquipmentStatus.Saving;
    try {
      const saved = await mediator.send(saveEquipment({ equipment: selected.value }));
      selected.value = [...saved.equipment];
      status.value = EquipmentStatus.Saved;
    } catch (error) {
      if (leaveIfSignedOut(error)) return;
      messageKey.value = toMessageKey(error, EQUIPMENT_ERROR_KEYS, EquipmentMessageKey.Failed);
      status.value = EquipmentStatus.SaveFailed;
    }
  }

  return { status, selected, messageKey, saving, editable, load, toggle, save };
}
