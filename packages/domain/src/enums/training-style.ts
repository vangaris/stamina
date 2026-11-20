/**
 * How a person likes to train. A style shapes which movements the main-strength slots take (a
 * calisthenics Program has pull-ups, a weightlifting Program has lifts from the Olympic family);
 * it is separate from Sport, which shapes the sport support. Dislikes and safety always win.
 */
export enum TrainingStyle {
  SimpleGym = 'simple-gym',
  CrossFit = 'crossfit',
  Calisthenics = 'calisthenics',
  Weightlifting = 'weightlifting',
  Hyrox = 'hyrox',
}
