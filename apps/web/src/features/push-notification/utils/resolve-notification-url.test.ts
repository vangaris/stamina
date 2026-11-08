import { describe, expect, it } from 'vitest';
import { resolveNotificationUrl } from './resolve-notification-url.ts';

const ORIGIN = 'https://app.stamina.example';
const dataOf = (url: unknown) => ({ url });

describe('resolveNotificationUrl', () => {
  it('opens a path on this origin', () => {
    expect(resolveNotificationUrl(dataOf('/today'), ORIGIN)).toBe(`${ORIGIN}/today`);
    expect(resolveNotificationUrl(dataOf('/settings/reminders?x=1'), ORIGIN)).toBe(
      `${ORIGIN}/settings/reminders?x=1`,
    );
  });

  it('opens an absolute URL on this origin', () => {
    expect(resolveNotificationUrl(dataOf(`${ORIGIN}/week`), ORIGIN)).toBe(`${ORIGIN}/week`);
  });

  it.each([
    'https://evil.example/today',
    '//evil.example/today',
    'http://app.stamina.example/today',
    'javascript:alert(1)',
    'http://',
    '',
  ])('falls back to Today for a URL that is not on this origin: "%s"', (url) => {
    expect(resolveNotificationUrl(dataOf(url), ORIGIN)).toBe(`${ORIGIN}/today`);
  });

  it.each([undefined, null, 'text', 7, {}, { url: 7 }, { url: null }])(
    'falls back to Today when the notification carries no url: %j',
    (data) => {
      expect(resolveNotificationUrl(data, ORIGIN)).toBe(`${ORIGIN}/today`);
    },
  );
});
