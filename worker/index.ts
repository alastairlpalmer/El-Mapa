/**
 * The Worker of the live game. Cloudflare serves the files of dist/ by itself; this code
 * runs only for the voice bundles (wrangler.jsonc, "run_worker_first"), which live in an
 * R2 bucket: the free plan serves at most 20,000 files from dist/. See docs/voices.md.
 */

/** The parts of the Workers types that this file uses. */
interface R2ObjectBody {
  body: ReadableStream;
  httpEtag: string;
  size: number;
}
interface Env {
  ASSETS: { fetch(request: Request): Promise<Response> };
  VOICES: { get(key: string): Promise<R2ObjectBody | null> };
}

/** "/audio/vb/<name>-<hash>.bin". The hash in the name: a bundle never changes. */
const BUNDLE = /^\/audio\/vb\/([a-z0-9.-]+\.bin)$/;

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const name = BUNDLE.exec(new URL(request.url).pathname)?.[1];
    if (!name || (request.method !== 'GET' && request.method !== 'HEAD')) {
      return env.ASSETS.fetch(request);
    }
    const object = await env.VOICES.get(`vb/${name}`);
    if (!object) return new Response('Not found', { status: 404 });
    return new Response(request.method === 'HEAD' ? null : object.body, {
      headers: {
        'content-type': 'application/octet-stream',
        'content-length': String(object.size),
        'cache-control': 'public, max-age=31536000, immutable',
        etag: object.httpEtag,
        'x-content-type-options': 'nosniff',
      },
    });
  },
};
