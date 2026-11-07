import { AnotherIdeaAnnouncementKey } from '../enums/another-idea-announcement-key.ts';

/** Says "new idea" when the dish changed and "the same idea" when it did not, so a tap is never silent. */
export function toAnotherIdeaAnnouncementKey(
  before: string | undefined,
  after: string | undefined,
): AnotherIdeaAnnouncementKey {
  return before === after ? AnotherIdeaAnnouncementKey.Same : AnotherIdeaAnnouncementKey.New;
}
