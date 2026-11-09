import { describe, expect, it } from 'vitest';
import { YourDataMessageKey } from '../enums/your-data-message-key.ts';
import { toOverviewCopy } from './to-overview-copy.ts';

describe('toOverviewCopy', () => {
  it('says the data is the person\u2019s own while consent is in force', () => {
    expect(toOverviewCopy(true)).toEqual({
      titleKey: YourDataMessageKey.Title,
      introKey: YourDataMessageKey.Intro,
    });
  });

  it('says health data is switched off once consent was withdrawn', () => {
    expect(toOverviewCopy(false)).toEqual({
      titleKey: YourDataMessageKey.OffTitle,
      introKey: YourDataMessageKey.OffBody,
    });
  });
});
