import { describe, expect, it } from 'vitest';
import { toCsvCell } from './to-csv-cell.ts';

describe('toCsvCell', () => {
  it('writes plain text, numbers and booleans as they are, and missing as empty', () => {
    expect(toCsvCell('squat')).toBe('squat');
    expect(toCsvCell(42.5)).toBe('42.5');
    expect(toCsvCell(false)).toBe('false');
    expect(toCsvCell(undefined)).toBe('');
  });

  it('quotes a cell with a comma, a quote or a line break, doubling the quotes', () => {
    expect(toCsvCell('a,b')).toBe('"a,b"');
    expect(toCsvCell('say "hi"')).toBe('"say ""hi"""');
    expect(toCsvCell('one\ntwo')).toBe('"one\ntwo"');
    expect(toCsvCell('one\r\ntwo')).toBe('"one\r\ntwo"');
  });

  it('keeps Greek text and spaces as they are', () => {
    expect(toCsvCell('Τένις  Πάντελ')).toBe('Τένις  Πάντελ');
  });

  it('puts an apostrophe before text a spreadsheet would read as a formula, and never before a number', () => {
    expect(toCsvCell('=SUM(A1)')).toBe("'=SUM(A1)");
    expect(toCsvCell('+1')).toBe("'+1");
    expect(toCsvCell('-1')).toBe("'-1");
    expect(toCsvCell('@x')).toBe("'@x");
    expect(toCsvCell('=a,b')).toBe(`"'=a,b"`);
    expect(toCsvCell(-1)).toBe('-1');
  });
});
