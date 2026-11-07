import { describe, expect, it } from 'vitest';
import { AnotherIdeaAnnouncementKey } from '../enums/another-idea-announcement-key.ts';
import { toAnotherIdeaAnnouncementKey } from './to-another-idea-announcement-key.ts';

describe('toAnotherIdeaAnnouncementKey', () => {
  it('announces a new idea when the dish changed', () => {
    expect(toAnotherIdeaAnnouncementKey('Greek salad', 'Lemon chicken')).toBe(
      AnotherIdeaAnnouncementKey.New,
    );
    expect(toAnotherIdeaAnnouncementKey(undefined, 'Lemon chicken')).toBe(
      AnotherIdeaAnnouncementKey.New,
    );
  });

  it('announces the same idea when the dish did not change', () => {
    expect(toAnotherIdeaAnnouncementKey('Greek salad', 'Greek salad')).toBe(
      AnotherIdeaAnnouncementKey.Same,
    );
  });
});
