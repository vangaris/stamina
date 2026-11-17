/** Where the Foods I avoid screen stands. */
export enum FoodDislikesStatus {
  Loading = 'loading',
  /** The list can be edited. */
  Ready = 'ready',
  /** Meals is not unlocked yet: the list is asked there first. */
  Locked = 'locked',
  /** Nutrition is switched off for the person. */
  Off = 'off',
  LoadFailed = 'load-failed',
  Saving = 'saving',
  Saved = 'saved',
  SaveFailed = 'save-failed',
}
