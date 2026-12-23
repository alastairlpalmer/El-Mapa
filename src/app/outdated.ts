const KEY = 'elmapa.reloadedAt';
const AGAIN_AFTER_MS = 60_000;

/**
 * After an update of the game, a page that is still open asks for code files that no
 * longer exist. Vite reports this. Load the page again to get the new version.
 * One time in a minute at most, so a real network problem does not reload for ever.
 */
export function reloadWhenOutdated(): void {
  window.addEventListener('vite:preloadError', (event) => {
    let last: number;
    try {
      last = Number(sessionStorage.getItem(KEY) ?? 0);
      sessionStorage.setItem(KEY, String(Date.now()));
    } catch {
      return; // No storage: the time of the last reload is not known.
    }
    if (Date.now() - last < AGAIN_AFTER_MS) return;
    event.preventDefault();
    window.location.reload();
  });
}
