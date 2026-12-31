import { create } from 'zustand';
import { skipOpeningAfterReload } from '@/opening/openingStore';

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
    skipOpeningAfterReload();
    window.location.reload();
  });
}

/** true = a newer version of the game is on this device, and this page is still the old one. */
export const useNewVersion = create<{ ready: boolean }>()(() => ({ ready: false }));

const CHECK_EVERY_MS = 60 * 60_000;

/**
 * The service worker opens the saved version of the game, and gets the new one behind it.
 * The old page then asks for sounds that the server does not have any more.
 * So: load the page again when the new version is ready. A player who has already done
 * something is not interrupted: they get a note with a button (StatusChips).
 */
export function watchForNewVersion(reload = () => window.location.reload()): void {
  if (!('serviceWorker' in navigator)) return;
  const worker = navigator.serviceWorker;
  // The first service worker of this device is not an update.
  let hadVersion = worker.controller !== null;
  let touched = false;
  const onTouch = () => (touched = true);
  window.addEventListener('pointerdown', onTouch, { capture: true, once: true });
  window.addEventListener('keydown', onTouch, { capture: true, once: true });

  worker.addEventListener('controllerchange', () => {
    if (!hadVersion) hadVersion = true;
    else if (touched) useNewVersion.setState({ ready: true });
    else {
      skipOpeningAfterReload();
      reload();
    }
  });

  // A page can stay open for days: ask for a new version from time to time.
  let checked = Date.now();
  document.addEventListener('visibilitychange', () => {
    if (document.hidden || Date.now() - checked < CHECK_EVERY_MS) return;
    checked = Date.now();
    void worker
      .getRegistration()
      .then((registration) => registration?.update())
      .catch(() => undefined); // No internet: ask again later.
  });
}
