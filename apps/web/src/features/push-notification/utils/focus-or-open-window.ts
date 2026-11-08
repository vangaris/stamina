import { WINDOW_CLIENTS_QUERY } from '../config.ts';
import type { FocusOrOpenWindowOptions } from '../types.ts';

/**
 * What a tap on the reminder does: focus a window of the app that is already open and move it to
 * `target`, or open a new one when there is none. A window of another origin is never reused.
 */
export async function focusOrOpenWindow({
  clients,
  origin,
  target,
}: FocusOrOpenWindowOptions): Promise<void> {
  const windows = await clients.matchAll(WINDOW_CLIENTS_QUERY);
  const open = windows.find(({ url }) => new URL(url).origin === origin);
  if (!open) {
    await clients.openWindow(target);
    return;
  }
  await open.focus();
  // Move the window to the reminder's page; an uncontrolled window refuses, and stays where it is.
  await open.navigate(target).catch(() => undefined);
}
