/** i18n keys of what an Event that was not added (or not cancelled) says; the components translate them. */
export enum EventMessageKey {
  Failed = 'calendarEvent.errors.failed',
  /** The day is more than a year ahead or before yesterday. */
  OutOfRange = 'calendarEvent.errors.outOfRange',
  MissingDate = 'calendarEvent.errors.missingDate',
  /** "Other" needs the sport's name. */
  MissingSport = 'calendarEvent.errors.missingSport',
  CancelFailed = 'calendarEvent.list.cancelFailed',
}
