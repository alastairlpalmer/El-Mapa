import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { downloadFiles, missingFiles } from '@/app/offlineFiles';

/** The caches of the browser, and a service worker that saves each file that is asked for. */
const saved = new Map<string, string[]>();
const reply = (type: string, status = 200) =>
  new Response('x', { status, headers: { 'content-type': type } });

beforeEach(() => {
  saved.clear();
  vi.stubGlobal('caches', {
    open: (name: string) =>
      Promise.resolve({
        keys: () =>
          Promise.resolve((saved.get(name) ?? []).map((p) => ({ url: `http://x.test${p}` }))),
      }),
  });
  vi.stubGlobal(
    'fetch',
    vi.fn((path: string) => {
      const name = path.startsWith('/audio/') ? 'el-mapa-voices' : 'el-mapa-art';
      saved.set(name, [...(saved.get(name) ?? []), path]);
      return Promise.resolve(reply('image/webp'));
    }),
  );
});
afterEach(() => vi.unstubAllGlobals());

const FILES = ['art/a.webp', 'art/b.webp', 'audio/voice/c.mp3'];

describe('offline files', () => {
  it('finds the files that are not on the device', async () => {
    saved.set('el-mapa-art', ['/art/a.webp']);
    await expect(missingFiles(FILES)).resolves.toEqual(['art/b.webp', 'audio/voice/c.mp3']);
  });

  it('downloads each file and counts it', async () => {
    const onDone = vi.fn();
    await expect(downloadFiles(FILES, onDone, new AbortController().signal)).resolves.toBe(true);
    expect(onDone).toHaveBeenCalledTimes(3);
    await expect(missingFiles(FILES)).resolves.toEqual([]);
  });

  it('is not complete when a file is missing on the server', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(reply('text/html', 404)));
    await expect(downloadFiles(FILES, vi.fn(), new AbortController().signal)).resolves.toBe(false);
  });

  it('stops when the player stops it', async () => {
    const stop = new AbortController();
    stop.abort();
    await expect(downloadFiles(FILES, vi.fn(), stop.signal)).resolves.toBe(false);
    expect(fetch).not.toHaveBeenCalled();
  });
});
