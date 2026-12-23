/**
 * Downloads every picture and voice, so the whole game works with no internet.
 * The service worker saves each file that the page asks for (vite.config.ts), so this
 * asks for all files, and then checks that they arrived.
 */
import { assetUrl } from '@/ui/asset';

const VOICE_CACHE = 'el-mapa-voices';
const ART_CACHE = 'el-mapa-art';
/** Downloads at the same time. More does not help on a phone. */
const PARALLEL = 6;
const SAVE_CHECKS = 20;
const SAVE_CHECK_MS = 500;

export interface OfflineList {
  bytes: number;
  files: string[];
}

/** The list from the build. Null when this device cannot save files, or in development. */
export async function loadOfflineList(): Promise<OfflineList | null> {
  if (!('caches' in globalThis) || !navigator.serviceWorker?.controller) return null;
  try {
    const response = await fetch(assetUrl('offline-files.json'));
    if (!response.headers.get('content-type')?.includes('json')) return null;
    return (await response.json()) as OfflineList;
  } catch {
    return null;
  }
}

/** The files that are not on this device yet. */
export async function missingFiles(files: readonly string[]): Promise<string[]> {
  const saved = new Set<string>();
  for (const name of [VOICE_CACHE, ART_CACHE]) {
    for (const request of await (await caches.open(name)).keys()) {
      saved.add(new URL(request.url).pathname);
    }
  }
  return files.filter((file) => !saved.has(assetUrl(file)));
}

/**
 * Downloads the files. `onDone` runs after each file. Resolves to false when a
 * file failed or the player stopped: the files that arrived stay on the device.
 */
export async function downloadFiles(
  files: readonly string[],
  onDone: () => void,
  signal: AbortSignal,
): Promise<boolean> {
  const queue = [...files];
  let ok = true;
  const worker = async () => {
    while (ok && !signal.aborted) {
      const file = queue.shift();
      if (file === undefined) return;
      try {
        const response = await fetch(assetUrl(file), { signal });
        if (!response.ok || response.headers.get('content-type')?.includes('text/html')) {
          throw new Error(`HTTP ${response.status}: ${file}`);
        }
        await response.arrayBuffer();
        onDone();
      } catch {
        ok = false;
      }
    }
  };
  await Promise.all(Array.from({ length: PARALLEL }, worker));
  if (!ok || signal.aborted) return false;
  // The service worker writes the last files a moment later.
  for (let i = 0; i < SAVE_CHECKS; i += 1) {
    if ((await missingFiles(files)).length === 0) return true;
    await new Promise((resolve) => setTimeout(resolve, SAVE_CHECK_MS));
  }
  return false;
}
