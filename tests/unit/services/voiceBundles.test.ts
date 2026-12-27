import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { resetVoiceBundles, voiceBlob } from '@/services/voiceBundles';

const BUNDLE = new Uint8Array([1, 2, 3, 4, 5, 6, 7, 8]);
const INDEX = {
  bundles: ['audio/vb/q-0-abc.bin'],
  files: { a: [0, 0, 3], b: [0, 3, 5] },
};

function server(routes: Record<string, () => Response>) {
  const fetcher = vi.fn((url: string) => {
    const route = Object.entries(routes).find(([path]) => url.endsWith(path));
    return Promise.resolve(route ? route[1]() : new Response('', { status: 404 }));
  });
  vi.stubGlobal('fetch', fetcher);
  return fetcher;
}
const json = (data: unknown) =>
  new Response(JSON.stringify(data), { headers: { 'content-type': 'application/json' } });
const bin = (data: Uint8Array<ArrayBuffer>, type = 'application/octet-stream') =>
  new Response(data, { headers: { 'content-type': type } });
const bytes = async (blob: Blob | null) => [...new Uint8Array(await blob!.arrayBuffer())];

beforeEach(() => resetVoiceBundles());
afterEach(() => vi.unstubAllGlobals());

describe('voiceBlob', () => {
  it('cuts the file out of its bundle, and reads the bundle once', async () => {
    const fetcher = server({
      'audio/voice-index.json': () => json(INDEX),
      'audio/vb/q-0-abc.bin': () => bin(BUNDLE),
    });
    const a = await voiceBlob('audio/voice/a.mp3');
    const b = await voiceBlob('audio/voice/b.mp3');
    expect(await bytes(a)).toEqual([1, 2, 3]);
    expect(await bytes(b)).toEqual([4, 5, 6, 7, 8]);
    expect(a?.type).toBe('audio/mpeg');
    expect(fetcher).toHaveBeenCalledTimes(2);
  });

  it('reads the index again when an update of the game removed the old bundle', async () => {
    let indexes = 0;
    server({
      'audio/voice-index.json': () => {
        indexes += 1;
        return json(indexes === 1 ? { ...INDEX, bundles: ['audio/vb/q-0-old.bin'] } : INDEX);
      },
      'audio/vb/q-0-abc.bin': () => bin(BUNDLE),
    });
    expect(await bytes(await voiceBlob('audio/voice/a.mp3'))).toEqual([1, 2, 3]);
    expect(indexes).toBe(2);
  });

  it('gives null for a file that is not in the index', async () => {
    server({ 'audio/voice-index.json': () => json(INDEX) });
    expect(await voiceBlob('audio/voice/zzz.mp3')).toBeNull();
  });

  it('reads the single file when there is no index (development)', async () => {
    server({
      'audio/voice-index.json': () =>
        new Response('<html>', { headers: { 'content-type': 'text/html' } }),
      'audio/voice/a.mp3': () => bin(new Uint8Array([9]), 'audio/mpeg'),
    });
    expect(await bytes(await voiceBlob('audio/voice/a.mp3'))).toEqual([9]);
  });

  it('reads the single file when the bundle is not there (the test build)', async () => {
    server({
      'audio/voice-index.json': () => json(INDEX),
      'audio/voice/b.mp3': () => bin(new Uint8Array([7]), 'audio/mpeg'),
    });
    expect(await bytes(await voiceBlob('audio/voice/b.mp3'))).toEqual([7]);
  });

  it('gives null when the bundle does not load, and tries again later', async () => {
    let up = false;
    server({
      'audio/voice-index.json': () => json(INDEX),
      'audio/vb/q-0-abc.bin': () => (up ? bin(BUNDLE) : new Response('', { status: 503 })),
    });
    expect(await voiceBlob('audio/voice/a.mp3')).toBeNull();
    up = true;
    expect(await bytes(await voiceBlob('audio/voice/a.mp3'))).toEqual([1, 2, 3]);
  });

  it('asks for the index again after a network error', async () => {
    let online = false;
    vi.stubGlobal(
      'fetch',
      vi.fn((url: string) => {
        if (!online) return Promise.reject(new TypeError('offline'));
        return Promise.resolve(url.endsWith('.json') ? json(INDEX) : bin(BUNDLE));
      }),
    );
    expect(await voiceBlob('audio/voice/b.mp3')).toBeNull();
    online = true;
    expect(await bytes(await voiceBlob('audio/voice/b.mp3'))).toEqual([4, 5, 6, 7, 8]);
  });
});
