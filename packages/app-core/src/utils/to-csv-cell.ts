import { CSV_FORMULA_ESCAPE, CSV_FORMULA_STARTS } from '../config.ts';

/** One CSV cell (RFC 4180): quoted, with doubled quotes, when it holds a comma, quote or line break. A text that starts like a spreadsheet formula gets an apostrophe in front, so opening the file never runs it. Missing is an empty cell. */
export function toCsvCell(value: string | number | boolean | undefined): string {
  if (value === undefined) return '';
  if (typeof value !== 'string') return String(value);
  const text = CSV_FORMULA_STARTS.some((start) => value.startsWith(start))
    ? `${CSV_FORMULA_ESCAPE}${value}`
    : value;
  return /[",\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
}
