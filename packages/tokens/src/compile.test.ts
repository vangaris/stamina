import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { compileTokens } from './compile.ts';
import { sources } from './sources.ts';
import type { TokenSources } from './types.ts';
import { flatten } from './utils/flatten.ts';

const roleNames = () => flatten(sources.colors).map((t) => t.path.join('.'));

describe('compiled CSS', () => {
  const css = compileTokens(sources);

  it('is what is committed, so the build was run after editing a token', () => {
    const committed = readFileSync(new URL('./tokens.css', import.meta.url), 'utf8');
    expect(committed).toBe(css);
  });

  it('carries the placeholder scales from the plan', () => {
    for (const line of [
      '--st-font-size-xs: 0.75rem;',
      '--st-font-size-sm: 0.875rem;',
      '--st-font-size-base: 1rem;',
      '--st-font-size-lg: 1.25rem;',
      '--st-font-size-xl: 1.5rem;',
      '--st-font-size-2xl: 2rem;',
      '--st-font-size-3xl: 3rem;',
      '--st-space-1: 0.25rem;',
      '--st-space-2: 0.5rem;',
      '--st-space-3: 0.75rem;',
      '--st-space-4: 1rem;',
      '--st-space-6: 1.5rem;',
      '--st-space-8: 2rem;',
      '--st-radius-md: 0rem;',
      '--st-radius-lg: 0rem;',
      '--st-radius-pill: 0rem;',
      '--st-rule-hairline: 1px;',
      '--st-rule-strong: 2px;',
      '--st-space-tap: 2.75rem;',
    ]) {
      expect(css).toContain(line);
    }
    // Archivo for Latin; it has no Greek, so Greek falls through to the device's own font.
    expect(css).toMatch(/--st-font-family-sans: Archivo, system-ui,/);
  });

  it('carries the heading scale and the uppercase kicker as utilities built from tokens', () => {
    expect(css).toMatch(/@utility type-title \{[^}]*font-size: var\(--st-font-size-title\);/s);
    expect(css).toMatch(/@utility type-title \{[^}]*overflow-wrap: break-word;/s);
    expect(css).toMatch(/@utility type-heading \{[^}]*font-size: var\(--st-font-size-xl\);/s);
    expect(css).toMatch(/@utility type-kicker \{[^}]*text-transform: uppercase;/s);
    for (const line of [
      '--st-font-size-title: 2.5rem;',
      '--st-font-weight-heading: 800;',
      '--st-font-weight-kicker: 600;',
      '--st-font-tracking-title: -0.03em;',
      '--st-font-tracking-heading: -0.015em;',
      '--st-font-tracking-kicker: 0.1em;',
    ]) {
      expect(css).toContain(line);
    }
  });

  it('defines every colour role once, for a light page whatever the device is set to', () => {
    for (const role of roleNames()) {
      const name = `--st-${role.replaceAll('.', '-')}:`;
      expect(css.split(name)).toHaveLength(2);
    }
    expect(css).toContain('color-scheme: light;');
    expect(css).not.toMatch(/dark|prefers-color-scheme/);
  });

  it('defines the shared focus style once, as an outside and an inside variant', () => {
    expect(css).toMatch(/@utility focus-ring \{[^}]*outline-offset: 2px/s);
    expect(css).toMatch(/@utility focus-ring-inset \{[^}]*outline-offset: -2px/s);
  });

  it('leaves Tailwind with no default colours', () => {
    expect(css).toContain('--color-*: initial;');
  });
});

describe('compiler errors', () => {
  const clone = (): TokenSources => structuredClone(sources);

  it('rejects an alias to a token that does not exist', () => {
    const broken = clone();
    (broken.colors.color as { bg: { $value: string } }).bg.$value = '{color.neutral.12345}';
    expect(() => compileTokens(broken)).toThrow(/does not exist/);
  });

  it('rejects a semantic token that holds a raw value', () => {
    const broken = clone();
    (broken.colors.color as { bg: { $value: string } }).bg.$value = '#ffffff';
    expect(() => compileTokens(broken)).toThrow(/must alias a primitive/);
  });
});
