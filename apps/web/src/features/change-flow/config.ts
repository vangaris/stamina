import { AppErrorCode } from '@stamina/app-core';
import { RoutePath } from '../../enums/route-path.ts';
import { IdeaNotice } from './enums/idea-notice.ts';

/** Where a person whose session has ended goes. */
export const ROUTE_WHEN_SIGNED_OUT = RoutePath.Start;

/** What a typed idea that could not be read says, by error code; anything else is `Failed`. */
export const IDEA_ERROR_NOTICES: Partial<Record<AppErrorCode, IdeaNotice>> = {
  [AppErrorCode.Offline]: IdeaNotice.Offline,
};
