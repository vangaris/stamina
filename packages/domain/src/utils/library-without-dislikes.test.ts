import { describe, expect, it } from 'vitest';
import { TrainingMode } from '../enums/training-mode.ts';
import { PADEL_GENERATION, WEEK_START } from '../testing/adaptation-fixtures.ts';
import type { GenerateWeekInput } from '../types.ts';
import { libraryWithoutDislikes } from './library-without-dislikes.ts';

const input: GenerateWeekInput = {
  ...PADEL_GENERATION,
  mode: TrainingMode.Full,
  weekInBlock: 1,
  startsOn: WEEK_START,
};

describe('libraryWithoutDislikes', () => {
  it('is the same library when nothing is disliked or the id is unknown', () => {
    expect(libraryWithoutDislikes(input, input.library, [])).toBe(input.library);
    expect(libraryWithoutDislikes(input, input.library, ['no-such-exercise'])).toBe(input.library);
  });

  it('leaves a disliked exercise out while the week can still be filled', () => {
    const target = input.library[0]!.id;

    const library = libraryWithoutDislikes(input, input.library, [target]);

    expect(library.some(({ id }) => id === target)).toBe(false);
    expect(library).toHaveLength(input.library.length - 1);
  });

  it('keeps the whole library when the dislikes would leave a Session empty', () => {
    const everything = input.library.map(({ id }) => id);

    expect(libraryWithoutDislikes(input, input.library, everything)).toBe(input.library);
  });
});
