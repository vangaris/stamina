import { AppErrorCode } from '@stamina/app-core';
import { Equipment } from '@stamina/domain';
import { RoutePath } from '../../enums/route-path.ts';
import { EquipmentMessageKey } from './enums/equipment-message-key.ts';

/** Where a person whose session has ended goes. */
export const ROUTE_WHEN_SIGNED_OUT = RoutePath.Start;

/** What a failed save says, by error code; anything else is `Failed`. */
export const EQUIPMENT_ERROR_KEYS: Partial<Record<AppErrorCode, EquipmentMessageKey>> = {
  [AppErrorCode.Offline]: EquipmentMessageKey.Offline,
};

/** The equipment the screen lists, in order. */
export const EQUIPMENT_CHOICES: readonly Equipment[] = Object.values(Equipment);
