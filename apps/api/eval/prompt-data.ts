import { PROMPT_DATA_MARKER } from '../src/picks/index.ts';

/** The data block of a prompt (the JSON after the marker), typed by the caller. */
export function dataOfPrompt<T>(prompt: string): T {
  return JSON.parse(
    prompt.slice(prompt.indexOf(PROMPT_DATA_MARKER) + PROMPT_DATA_MARKER.length),
  ) as T;
}
