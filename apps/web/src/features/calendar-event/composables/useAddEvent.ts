import {
  AppError,
  AppErrorCode,
  ProfileStatus,
  addEvent,
  getProfile,
  isQueued,
} from '@stamina/app-core';
import { RecordStatus, type SavedProfile } from '@stamina/contracts';
import { toLocalDate } from '@stamina/dates';
import { EventKind } from '@stamina/domain';
import { newId } from '@stamina/ids';
import { computed, ref } from 'vue';
import { useMediator } from '../../../mediator.ts';
import { useSuggestionFlow } from '../../change-flow/index.ts';
import { DEFAULT_EVENT_MINUTES, MESSAGE_FOR_REJECTION, ROUTE_WHEN_SIGNED_OUT } from '../config.ts';
import { AddEventStatus } from '../enums/add-event-status.ts';
import { EventMessageKey } from '../enums/event-message-key.ts';
import type { UseAddEventOptions } from '../types.ts';
import { eventDateError } from '../utils/event-date-error.ts';
import { toEventSport } from '../utils/to-event-sport.ts';

/**
 * Planning an Event: the kind, the day, how long, and the sport when it is "other". Saving sends
 * it with an id made here (a second tap or a replay cannot make two); with no signal it waits on
 * the device. When the Event raised a suggestion (it falls close to a heavy Session) the Change
 * flow opens for it, and what the person chooses there is accepted through the usual path.
 */
export function useAddEvent(options: UseAddEventOptions) {
  const mediator = options.mediator ?? useMediator();
  const makeId = options.newId ?? newId;
  const now = options.now ?? (() => new Date());
  const today = () => toLocalDate(now());

  const open = ref(false);
  const status = ref(AddEventStatus.Idle);
  const messageKey = ref<EventMessageKey | undefined>();
  const queued = ref(false);
  const kind = ref<EventKind>(EventKind.Padel);
  const date = ref('');
  const minutes = ref(DEFAULT_EVENT_MINUTES);
  const otherName = ref('');
  /** The suggestion an added Event raised, while the person is choosing how to change the plan. */
  const suggestion = useSuggestionFlow({
    onNavigate: options.onNavigate,
    onChanged: options.onChanged,
    ...(options.mediator ? { mediator: options.mediator } : {}),
  });
  let profileSport: SavedProfile['sport'] | undefined;
  /** Kept across a failed try, so sending it again cannot make a second Event. */
  let attemptId: string | undefined;

  const saving = computed(() => status.value === AddEventStatus.Saving);

  function signedOut(error: unknown): boolean {
    if (!(error instanceof AppError) || error.code !== AppErrorCode.Unauthorized) return false;
    options.onNavigate(ROUTE_WHEN_SIGNED_OUT);
    return true;
  }

  async function openSheet() {
    if (saving.value) return;
    if (profileSport === undefined) {
      try {
        const state = await mediator.send(getProfile());
        if (state.status === ProfileStatus.Present) profileSport = state.profile.sport;
      } catch (error) {
        if (signedOut(error)) return;
        // No signal: a competition is planned in Padel until the profile can be read.
      }
    }
    kind.value = EventKind.Padel;
    date.value = today();
    minutes.value = DEFAULT_EVENT_MINUTES;
    otherName.value = '';
    messageKey.value = undefined;
    queued.value = false;
    attemptId = undefined;
    open.value = true;
  }

  async function save() {
    if (saving.value) return;
    messageKey.value = undefined;
    const dateError = eventDateError(date.value, today());
    if (dateError) {
      messageKey.value = dateError;
      return;
    }
    const sport = toEventSport(kind.value, profileSport, otherName.value);
    if (sport === undefined) {
      messageKey.value = EventMessageKey.MissingSport;
      return;
    }
    attemptId ??= makeId();
    status.value = AddEventStatus.Saving;
    try {
      const result = await mediator.send(
        addEvent({
          id: attemptId,
          kind: kind.value,
          sport,
          date: date.value,
          minutes: minutes.value,
        }),
      );
      if (isQueued(result)) {
        queued.value = true;
        open.value = false;
        return;
      }
      if (result.status === RecordStatus.Rejected) {
        messageKey.value = MESSAGE_FOR_REJECTION[result.reason];
        return;
      }
      open.value = false;
      options.onChanged();
      if (result.suggestionId !== null) await suggestion.openFor(result.suggestionId);
    } catch (error) {
      if (signedOut(error)) return;
      messageKey.value = EventMessageKey.Failed;
    } finally {
      status.value = AddEventStatus.Idle;
    }
  }

  return {
    open,
    status,
    saving,
    messageKey,
    queued,
    kind,
    date,
    minutes,
    otherName,
    choosing: suggestion.choosing,
    choosingOpen: suggestion.open,
    openSheet,
    save,
    choose: suggestion.choose,
    keep: suggestion.keep,
  };
}
