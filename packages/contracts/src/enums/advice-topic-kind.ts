/** What an Advice question is about: the whole plan, one meal, one food, one Session, one exercise, one day, one week or one Event. */
export enum AdviceTopicKind {
  Plan = 'plan',
  Meal = 'meal',
  Food = 'food',
  Session = 'session',
  Exercise = 'exercise',
  /** One day of the Calendar, with its Session if it has one. */
  Day = 'day',
  /** One week of the Calendar. */
  Week = 'week',
  /** An Event the person planned. */
  Event = 'event',
}
