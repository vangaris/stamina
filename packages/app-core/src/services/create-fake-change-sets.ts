import {
  ApiError,
  ChangeSetRejection,
  HttpStatus,
  RecordStatus,
  type ChangeSet,
  type ExportedChangeSet,
  type UndoChangeSetResult,
} from '@stamina/contracts';
import { UNDO_WINDOW_HOURS, type AdaptationRule, type ChangeScope } from '@stamina/domain';
import type { FakeAdaptationContext } from './create-fake-adaptations.ts';
import type { FakeWeek } from '../types.ts';

const MS_PER_HOUR = 60 * 60 * 1000;

interface StoredChangeSet {
  changeSet: ChangeSet;
  /** The user's week as it was before the change: what an Undo puts back. */
  before: FakeWeek;
  undone: boolean;
}

/**
 * What the fake API remembers of Change sets, with the server's rules in miniature: an accepted
 * Adaptation leaves one (with the week before it), an Undo puts that week back unless a Session
 * of the current week has logged sets or a finish (`SessionStarted`) or the window passed
 * (`WindowPassed`), and a repeat of an Undo changes nothing. The fake keeps one week, so there is
 * no "replaced since" case.
 */
export function createFakeChangeSets() {
  const changeSets = new Map<string, StoredChangeSet[]>();
  const read = (userId: string) => changeSets.get(userId) ?? [];
  const shown = ({ changeSet, undone }: StoredChangeSet): ChangeSet => ({ ...changeSet, undone });

  return {
    /** The user's Change sets, newest first. */
    list: (userId: string): ChangeSet[] => [...read(userId)].reverse().map(shown),
    /** The Change sets for the data export, oldest first. */
    all: (userId: string): ExportedChangeSet[] =>
      read(userId).map(({ changeSet, undone }) => ({
        id: changeSet.id,
        trigger: changeSet.trigger,
        scope: changeSet.scope,
        ruleIds: [changeSet.trigger],
        rulesVersion: 1,
        inputsHash: '0'.repeat(64),
        createdAt: changeSet.createdAt,
        sessionIds: [],
        undoneAt: undone ? changeSet.createdAt : null,
      })),
    /** Account deletion. */
    forget: (userId: string) => void changeSets.delete(userId),
    /** An accepted change: remembers the week before it and returns the new Change set's id. */
    record(userId: string, trigger: AdaptationRule, scope: ChangeScope, before: FakeWeek): string {
      const createdAt = new Date();
      const id = crypto.randomUUID();
      changeSets.set(userId, [
        ...read(userId),
        {
          changeSet: {
            id,
            trigger,
            scope,
            createdAt: createdAt.toISOString(),
            undoableUntil: new Date(
              createdAt.getTime() + UNDO_WINDOW_HOURS * MS_PER_HOUR,
            ).toISOString(),
            undone: false,
          },
          before: structuredClone(before),
          undone: false,
        },
      ]);
      return id;
    },
    undo(context: FakeAdaptationContext, id: string): UndoChangeSetResult {
      const stored = read(context.userId).find(({ changeSet }) => changeSet.id === id);
      if (stored === undefined) throw new ApiError(HttpStatus.NotFound);
      const rejected = (reason: ChangeSetRejection): UndoChangeSetResult => ({
        status: RecordStatus.Rejected,
        reason,
        program: context.program(),
      });
      if (stored.undone) {
        return {
          status: RecordStatus.Saved,
          recorded: false,
          changeSet: shown(stored),
          program: context.program(),
        };
      }
      if (Date.now() > Date.parse(stored.changeSet.undoableUntil)) {
        return rejected(ChangeSetRejection.WindowPassed);
      }
      const week = context.week;
      if (week && !week.sessions.every(({ id: sessionId }) => context.isUntouched(sessionId))) {
        return rejected(ChangeSetRejection.SessionStarted);
      }
      context.commit(stored.before, new Map());
      stored.undone = true;
      return {
        status: RecordStatus.Saved,
        recorded: true,
        changeSet: shown(stored),
        program: context.program(),
      };
    },
  };
}
