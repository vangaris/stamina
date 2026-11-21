import {
  AppError,
  AppErrorCode,
  acceptEventPrep,
  getEventPrep,
  undoChangeSet,
} from '@stamina/app-core';
import { RecordStatus, type EventPrepDraft } from '@stamina/contracts';
import { ref } from 'vue';
import { useMediator } from '../../../mediator.ts';
import { ROUTE_WHEN_SIGNED_OUT } from '../config.ts';
import { EventPrepStatus } from '../enums/event-prep-status.ts';
import type { UseEventPrepOptions } from '../types.ts';

/**
 * Preparing for one tournament: read the draft the rules make (the Sessions they would ease off
 * or build up, with sets before and after, or why there is none), accept it as one change, and
 * undo it. Nothing changes until the person accepts, and accepting is never queued: it needs the
 * server. `onChanged` runs after the plan changed (accepted or undone), so the Calendar reads it
 * again.
 */
export function useEventPrep(options: UseEventPrepOptions) {
  const mediator = options.mediator ?? useMediator();

  const status = ref(EventPrepStatus.Loading);
  const draft = ref<EventPrepDraft | undefined>();
  /** An accept the server refused or that failed: shown, and the draft stays. */
  const failed = ref(false);
  let changeSetId: string | undefined;

  function signedOut(error: unknown): boolean {
    if (!(error instanceof AppError) || error.code !== AppErrorCode.Unauthorized) return false;
    options.onNavigate(ROUTE_WHEN_SIGNED_OUT);
    return true;
  }

  async function load(activityId: string) {
    status.value = EventPrepStatus.Loading;
    failed.value = false;
    changeSetId = undefined;
    try {
      draft.value = await mediator.send(getEventPrep(activityId));
      status.value = EventPrepStatus.Ready;
    } catch (error) {
      if (signedOut(error)) return;
      status.value = EventPrepStatus.LoadFailed;
    }
  }

  async function accept(activityId: string) {
    if (status.value !== EventPrepStatus.Ready || draft.value?.refusal !== null) return;
    status.value = EventPrepStatus.Accepting;
    failed.value = false;
    try {
      const result = await mediator.send(acceptEventPrep(activityId));
      if (result.status === RecordStatus.Saved) {
        changeSetId = result.changeSetId;
        status.value = EventPrepStatus.Accepted;
        options.onChanged();
        return;
      }
      // The rules refused now (the weeks moved on): show what they say, and read the draft again.
      failed.value = true;
      await load(activityId);
      failed.value = true;
    } catch (error) {
      if (signedOut(error)) return;
      failed.value = true;
      status.value = EventPrepStatus.Ready;
    }
  }

  async function undo() {
    if (status.value !== EventPrepStatus.Accepted || changeSetId === undefined) return;
    try {
      const result = await mediator.send(undoChangeSet(changeSetId));
      if (result.status === RecordStatus.Saved) {
        status.value = EventPrepStatus.Undone;
        options.onChanged();
        return;
      }
      failed.value = true;
    } catch (error) {
      if (signedOut(error)) return;
      failed.value = true;
    }
  }

  return { status, draft, failed, load, accept, undo };
}
