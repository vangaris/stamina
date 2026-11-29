import { watch } from 'node:fs';

/**
 * Calls `onChange` once, `debounceMs` after the last matching change in any of the watched
 * directories (a pull or a branch switch rewrites many files at once). Directories are watched
 * rather than files, because git replaces a file instead of writing into it. Returns a function
 * that stops watching.
 *
 * @param {{ dir: string, matches: (name: string) => boolean }[]} targets
 * @param {() => void} onChange
 */
export function watchForChanges(targets, onChange, { debounceMs = 1000 } = {}) {
  let timer;
  const watchers = targets.map(({ dir, matches }) =>
    watch(dir, (_event, name) => {
      if (name === null || !matches(String(name))) return;
      clearTimeout(timer);
      timer = setTimeout(onChange, debounceMs);
    }),
  );
  return () => {
    clearTimeout(timer);
    for (const watcher of watchers) watcher.close();
  };
}
