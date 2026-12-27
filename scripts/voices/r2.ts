/**
 * A small client for one R2 bucket, through the Cloudflare REST API.
 * The key: CLOUDFLARE_API_TOKEN (Account > Workers R2 Storage > Edit). In a Claude cloud
 * session the key is a network secret: the proxy adds it, so the variable can be empty.
 * The account: CLOUDFLARE_ACCOUNT_ID, or the first account of the key.
 */
const API = 'https://api.cloudflare.com/client/v4';

interface Envelope<T> {
  success: boolean;
  errors?: { code: number; message: string }[];
  result: T;
  result_info?: { cursor?: string; is_truncated?: boolean | string };
}

export class R2 {
  private constructor(
    private readonly account: string,
    readonly bucket: string,
  ) {}

  private static headers(): Record<string, string> {
    // The proxy replaces this value with the network secret.
    return { authorization: `Bearer ${process.env.CLOUDFLARE_API_TOKEN ?? 'from-network-secret'}` };
  }

  private static async call<T>(path: string, init: RequestInit = {}): Promise<Envelope<T>> {
    const response = await fetch(`${API}${path}`, {
      ...init,
      headers: { ...R2.headers(), ...(init.headers as Record<string, string> | undefined) },
    });
    const body = (await response.json()) as Envelope<T>;
    if (!body.success) {
      throw new Error(`Cloudflare ${path}: ${response.status} ${JSON.stringify(body.errors)}`);
    }
    return body;
  }

  static async open(bucket: string): Promise<R2> {
    let account = process.env.CLOUDFLARE_ACCOUNT_ID ?? '';
    if (account === '') {
      const { result } = await R2.call<{ id: string }[]>('/accounts');
      account = result[0]?.id ?? '';
      if (account === '') throw new Error('The key reaches no Cloudflare account.');
    }
    return new R2(account, bucket);
  }

  private get base(): string {
    return `/accounts/${this.account}/r2/buckets`;
  }

  /** Makes the bucket if it is not there. */
  async ensureBucket(): Promise<void> {
    const { result } = await R2.call<{ buckets: { name: string }[] }>(this.base);
    if (result.buckets.some((b) => b.name === this.bucket)) return;
    await R2.call(this.base, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ name: this.bucket }),
    });
  }

  /** Every key below a prefix. */
  async list(prefix: string): Promise<Set<string>> {
    const keys = new Set<string>();
    let cursor = '';
    for (;;) {
      const query = new URLSearchParams({ prefix, per_page: '1000' });
      if (cursor) query.set('cursor', cursor);
      const page = await R2.call<{ key: string }[]>(`${this.base}/${this.bucket}/objects?${query}`);
      for (const object of page.result) keys.add(object.key);
      cursor = page.result_info?.cursor ?? '';
      const more = page.result_info?.is_truncated;
      if (!cursor || more === false || more === 'false') return keys;
    }
  }

  private objectUrl(key: string): string {
    return `${API}${this.base}/${this.bucket}/objects/${key.split('/').map(encodeURIComponent).join('/')}`;
  }

  async put(key: string, data: Buffer, type: string): Promise<void> {
    for (let attempt = 1; ; attempt += 1) {
      const response = await fetch(this.objectUrl(key), {
        method: 'PUT',
        headers: { ...R2.headers(), 'content-type': type },
        body: new Uint8Array(data),
      });
      if (response.ok) return;
      if (attempt >= 8)
        throw new Error(`R2 put ${key}: ${response.status} ${await response.text()}`);
      // 429: too many requests. Wait as the server says, else longer each time.
      const wait = Number(response.headers.get('retry-after')) || 2 ** attempt;
      await new Promise((done) => setTimeout(done, 1000 * Math.min(wait, 120)));
    }
  }

  async get(key: string): Promise<Buffer | null> {
    for (let attempt = 1; ; attempt += 1) {
      const response = await fetch(this.objectUrl(key), { headers: R2.headers() });
      if (response.status === 404) return null;
      if (response.ok) return Buffer.from(await response.arrayBuffer());
      if (attempt >= 8) throw new Error(`R2 get ${key}: ${response.status}`);
      const wait = Number(response.headers.get('retry-after')) || 2 ** attempt;
      await new Promise((done) => setTimeout(done, 1000 * Math.min(wait, 120)));
    }
  }
}

/** Runs `work` on each item, `parallel` at a time. */
export async function eachLimited<T>(
  items: readonly T[],
  parallel: number,
  work: (item: T) => Promise<void>,
): Promise<void> {
  const queue = [...items];
  await Promise.all(
    Array.from({ length: parallel }, async () => {
      for (let item = queue.shift(); item !== undefined; item = queue.shift()) await work(item);
    }),
  );
}
