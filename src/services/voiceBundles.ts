/**
 * Voice files come in bundles on the live server (scripts/voices/bundle.ts): the free
 * Cloudflare plan serves at most 20,000 files. This reads one voice file out of its bundle.
 * The server sends whole files only, so a bundle is read in full and kept for a while.
 * In development there is no index: then the single file is read.
 */
const INDEX = 'audio/voice-index.json';
const FILE = /^audio\/voice\/(.+)\.mp3$/;
/** Bundles kept in memory. A quest uses one or two. */
const KEEP = 6;

interface VoiceIndex {
  bundles: string[];
  files: Record<string, [number, number, number]>;
}

let index: Promise<VoiceIndex | null> | undefined;
const bundles = new Map<string, Promise<ArrayBuffer>>();

const url = (path: string) => `${import.meta.env.BASE_URL}${path}`;

/** A server can answer a missing file with the start page. */
function isReal(response: Response): boolean {
  return response.ok && !response.headers.get('content-type')?.includes('text/html');
}

function loadIndex(): Promise<VoiceIndex | null> {
  index ??= fetch(url(INDEX)).then(
    // No index (development): the single files are there.
    async (response) =>
      isReal(response) ? ((await response.json().catch(() => null)) as VoiceIndex | null) : null,
    (error: unknown) => {
      // No internet and no saved index: ask again next time.
      index = undefined;
      throw error;
    },
  );
  return index;
}

function loadBundle(path: string): Promise<ArrayBuffer> {
  let bundle = bundles.get(path);
  if (bundle) {
    // The newest is last.
    bundles.delete(path);
  } else {
    bundle = fetch(url(path)).then(async (response) => {
      if (!isReal(response)) throw new Error(`No voice bundle: ${path}`);
      return response.arrayBuffer();
    });
    bundle.catch(() => bundles.delete(path));
  }
  bundles.set(path, bundle);
  for (const old of bundles.keys()) {
    if (bundles.size <= KEEP) break;
    bundles.delete(old);
  }
  return bundle;
}

async function singleFile(path: string): Promise<Blob | null> {
  const response = await fetch(url(path));
  return isReal(response) ? response.blob() : null;
}

async function readVoice(path: string): Promise<Blob | null> {
  const name = FILE.exec(path)?.[1];
  const found = name === undefined ? null : await loadIndex();
  const place = name === undefined ? undefined : found?.files[name];
  const bundle = place && found?.bundles[place[0]];
  if (!place || !bundle) return found ? null : await singleFile(path);
  const [, start, length] = place;
  const data = await loadBundle(bundle).catch(() => null);
  if (data) return new Blob([data.slice(start, start + length)], { type: 'audio/mpeg' });
  // No bundle. The test build has no Worker for the bundles, but it has the single file.
  // Else the game was updated: voiceBlob reads the index again.
  const single = await singleFile(path).catch(() => null);
  if (single) return single;
  throw new Error(`No voice bundle: ${bundle}`);
}

/** The sound of a voice file ("audio/voice/<name>.mp3"), or null when it cannot load. */
export async function voiceBlob(path: string): Promise<Blob | null> {
  try {
    return await readVoice(path);
  } catch {
    // The game was updated while this page was open: the index names old bundles.
    index = undefined;
    return readVoice(path).catch(() => null);
  }
}

/** For tests: forget the index and the bundles. */
export function resetVoiceBundles(): void {
  index = undefined;
  bundles.clear();
}
