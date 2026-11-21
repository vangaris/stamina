import { SessionFocus } from '@stamina/domain';
import { TagTone } from '@stamina/ui-tag';

const TONES: Record<SessionFocus, TagTone> = {
  [SessionFocus.Lower]: TagTone.Lower,
  [SessionFocus.Upper]: TagTone.Upper,
  [SessionFocus.Recovery]: TagTone.Recovery,
};

/** The colour family of a Session focus; the focus name is always shown beside it. */
export function toFocusTone(focus: SessionFocus): TagTone {
  return TONES[focus];
}
