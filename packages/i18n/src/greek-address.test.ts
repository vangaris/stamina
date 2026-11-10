import { describe, expect, it } from 'vitest';
import { messages } from './config.ts';
import { Locale } from './enums/locale.ts';
import { flattenMessages } from './utils/flatten-messages.ts';

// Style guide (docs/greek-style-guide.md): informal «εσύ», never the formal «εσείς».
const FORMAL_ADDRESS = /(?<![α-ωά-ώ])(σας|σάς|εσείς|εσεις)(?![α-ωά-ώ])/i;

describe('the Greek messages', () => {
  it('address the person informally, never as «εσείς» or «σας»', () => {
    const formal = Object.entries(flattenMessages(messages[Locale.El]))
      .filter(([, value]) => FORMAL_ADDRESS.test(value))
      .map(([key]) => key);
    expect(formal).toEqual([]);
  });
});
