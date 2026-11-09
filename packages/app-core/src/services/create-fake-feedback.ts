import {
  ApiError,
  HttpStatus,
  RecordStatus,
  type AnswerWeek4,
  type ExportedFeedback,
  type FeedbackPrompt,
  type RecordFeedbackResult,
  type SubmitFeedback,
} from '@stamina/contracts';
import { FeedbackKind, isInWeek4Window } from '@stamina/domain';

/**
 * What the fake API remembers of feedback, with the server's rules: append-only and idempotent by
 * id (a replay answers `recorded: false`; an id that is another person's is a `409`); one week-4
 * answer per person (`409` for a second, `400` outside the person's days 22 to 28, counted from
 * `profileCreatedAt`, via the domain's `isInWeek4Window`).
 */
export function createFakeFeedback() {
  const byUser = new Map<string, ExportedFeedback[]>();
  const read = (userId: string) => byUser.get(userId) ?? [];
  const ownerOf = (id: string) =>
    [...byUser].find(([, rows]) => rows.some((row) => row.id === id))?.[0];
  const hasAnswered = (userId: string) =>
    read(userId).some(({ kind }) => kind === FeedbackKind.Week4);

  /** Appends the row unless the id is already the person's (a replay) or someone else's (`409`). */
  const store = (userId: string, row: ExportedFeedback): RecordFeedbackResult => {
    const owner = ownerOf(row.id);
    if (owner === userId) return { status: RecordStatus.Saved, recorded: false };
    if (owner !== undefined) throw new ApiError(HttpStatus.Conflict);
    byUser.set(userId, [...read(userId), row]);
    return { status: RecordStatus.Saved, recorded: true };
  };

  return {
    /** Everything the user sent, oldest first (the data export). */
    all: read,
    /** Account deletion. */
    forget(userId: string): void {
      byUser.delete(userId);
    },
    submit(userId: string, { id, message }: SubmitFeedback): RecordFeedbackResult {
      return store(userId, {
        id,
        kind: FeedbackKind.Comment,
        message,
        wouldPay: null,
        nps: null,
        createdAt: new Date().toISOString(),
      });
    },
    prompt(userId: string, profileCreatedAt: Date | undefined, now: Date): FeedbackPrompt {
      return {
        due:
          profileCreatedAt !== undefined &&
          isInWeek4Window(profileCreatedAt, now) &&
          !hasAnswered(userId),
      };
    },
    answerWeek4(
      userId: string,
      { id, wouldPay, nps, message }: AnswerWeek4,
      profileCreatedAt: Date | undefined,
      now: Date,
    ): RecordFeedbackResult {
      if (ownerOf(id) === userId) return { status: RecordStatus.Saved, recorded: false };
      if (hasAnswered(userId)) throw new ApiError(HttpStatus.Conflict);
      if (profileCreatedAt === undefined || !isInWeek4Window(profileCreatedAt, now)) {
        throw new ApiError(HttpStatus.BadRequest);
      }
      return store(userId, {
        id,
        kind: FeedbackKind.Week4,
        message: message ?? null,
        wouldPay,
        nps,
        createdAt: now.toISOString(),
      });
    },
  };
}
