import { SessionProgress } from '../enums/session-progress.ts';

/**
 * The slide to show first: the first Session that is not done yet, so the person lands on what
 * is next. When every Session is done (or there are none), the last one.
 */
export function firstOpenIndex(
  sessions: readonly { id: string }[],
  progress: Readonly<Record<string, SessionProgress | undefined>>,
): number {
  const open = sessions.findIndex(({ id }) => progress[id] !== SessionProgress.Done);
  return open === -1 ? Math.max(sessions.length - 1, 0) : open;
}
