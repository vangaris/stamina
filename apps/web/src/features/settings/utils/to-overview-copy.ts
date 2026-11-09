import { YourDataMessageKey } from '../enums/your-data-message-key.ts';
import type { OverviewCopy } from '../types.ts';

/** The overview's heading and first paragraph: the plain ones while the health-data consent is in force, the "switched off" ones after it was withdrawn. */
export function toOverviewCopy(consentActive: boolean): OverviewCopy {
  return consentActive
    ? { titleKey: YourDataMessageKey.Title, introKey: YourDataMessageKey.Intro }
    : { titleKey: YourDataMessageKey.OffTitle, introKey: YourDataMessageKey.OffBody };
}
