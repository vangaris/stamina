import { describe, expect, it } from 'vitest';
import { PUSH_DEFAULT_URL, PUSH_FALLBACK_COPY } from '../config.ts';
import { PushLanguage } from '../enums/push-language.ts';
import { parsePushPayload } from './parse-push-payload.ts';

const english = PUSH_FALLBACK_COPY[PushLanguage.En];
const greek = PUSH_FALLBACK_COPY[PushLanguage.El];

describe('parsePushPayload', () => {
  it('reads the title, body and url the server sent', () => {
    const raw = JSON.stringify({
      title: 'Stamina',
      body: 'Time for your daily Check-in',
      url: '/calendar',
    });

    expect(parsePushPayload(raw, 'en')).toEqual({
      title: 'Stamina',
      body: 'Time for your daily Check-in',
      url: '/calendar',
    });
  });

  it('falls back to the fixed text in English for an empty push', () => {
    expect(parsePushPayload(null, 'en-GB')).toEqual({ ...english, url: PUSH_DEFAULT_URL });
    expect(parsePushPayload('', 'fr')).toEqual({ ...english, url: PUSH_DEFAULT_URL });
  });

  it('falls back to the fixed text in Greek for a Greek phone', () => {
    expect(parsePushPayload(null, 'el')).toEqual({ ...greek, url: PUSH_DEFAULT_URL });
    expect(parsePushPayload(null, 'el-GR')).toEqual({ ...greek, url: PUSH_DEFAULT_URL });
  });

  it('does not take a language that merely starts with el for Greek', () => {
    expect(parsePushPayload(null, 'elx').body).toBe(english.body);
  });

  it.each(['not json', '[1,2]', 'null', '7', '"text"'])(
    'falls back for a payload that is not an object: %s',
    (raw) => {
      expect(parsePushPayload(raw, 'en')).toEqual({ ...english, url: PUSH_DEFAULT_URL });
    },
  );

  it('replaces only the fields that are missing, empty or not text', () => {
    const raw = JSON.stringify({ title: '   ', body: 'Custom body', url: 42 });

    expect(parsePushPayload(raw, 'en')).toEqual({
      title: english.title,
      body: 'Custom body',
      url: PUSH_DEFAULT_URL,
    });
  });
});
