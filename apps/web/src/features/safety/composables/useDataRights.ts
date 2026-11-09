import { AppError, AppErrorCode, deleteAccount, exportData, signOut } from '@stamina/app-core';
import { ref } from 'vue';
import { RoutePath } from '../../../enums/route-path.ts';
import { toMessageKey } from '../../../utils/to-message-key.ts';
import { unsubscribeFromPush } from '../../reminders/index.ts';
import { DATA_RIGHTS_ERROR_KEYS } from '../config.ts';
import { DataRightsMessageKey } from '../enums/data-rights-message-key.ts';
import type { UseDataRightsOptions } from '../types.ts';
import { buildExportFiles } from '../utils/build-export-files.ts';
import { downloadFile } from '../utils/download-file.ts';

/**
 * What a person can do with their own data from any screen that offers it: export it (JSON and a
 * Logs CSV), delete everything (then they are signed out and sent to the start) or just sign out.
 * Owns the busy flag, the message for what failed and the "downloaded" note, and sends a
 * signed-out person back to the start. Never logs the data it handles.
 */
export function useDataRights(options: UseDataRightsOptions) {
  const save = options.save ?? downloadFile;
  const unsubscribePush = options.unsubscribePush ?? (() => unsubscribeFromPush({ host: window }));

  const errorKey = ref<DataRightsMessageKey | undefined>();
  const exported = ref(false);
  const busy = ref(false);

  /** Runs one button's work: busy meanwhile, a message for what fails, back to the start if signed out. */
  async function run(work: () => Promise<void>) {
    if (busy.value) return;
    busy.value = true;
    errorKey.value = undefined;
    try {
      await work();
    } catch (error) {
      if (error instanceof AppError && error.code === AppErrorCode.Unauthorized) {
        return options.onNavigate(RoutePath.Start);
      }
      errorKey.value = toMessageKey(error, DATA_RIGHTS_ERROR_KEYS, DataRightsMessageKey.Unknown);
    } finally {
      busy.value = false;
    }
  }

  /** Forgets the last message and the "downloaded" note (the screen changed). */
  function reset() {
    errorKey.value = undefined;
    exported.value = false;
  }

  const exportMyData = () =>
    run(async () => {
      for (const file of buildExportFiles(await options.mediator.send(exportData()))) save(file);
      exported.value = true;
    });

  const deleteEverything = () =>
    run(async () => {
      await options.mediator.send(deleteAccount());
      // The data is gone; failing to end the session must not look like failing to delete.
      await options.mediator.send(signOut()).catch(() => undefined);
      await unsubscribePush().catch(() => undefined);
      options.onNavigate(RoutePath.Start);
    });

  const leave = () =>
    run(async () => {
      await options.mediator.send(signOut());
      // The server already forgot this phone's device; the browser's own subscription goes too.
      await unsubscribePush().catch(() => undefined);
      options.onNavigate(RoutePath.Start);
    });

  return { errorKey, exported, busy, run, reset, exportMyData, deleteEverything, leave };
}
