/**
 * Puts the voices in the R2 bucket of the live game, and writes the index that the
 * game reads (src/content/voiceIndex.json). Run it after "npm run voices". See
 * docs/voices.md, "Storage".
 *
 * 1. A voice file that is not in assets/audio/voice is cut out of its bundle in the
 *    bucket (the last index says where), so a fresh copy of the repository also works.
 * 2. The files are packed in bundles by quest; each new bundle goes to "vb/<name>.bin".
 * 3. The index of the bundles goes to src/content/voiceIndex.json (commit it).
 *
 * New voice files do not go into Git (.gitignore). The Cloudflare API allows about 4
 * requests a second, so the script sends only bundles, not single files.
 *
 * Usage: NODE_USE_ENV_PROXY=1 npx tsx scripts/voices/upload.ts
 *        npx tsx scripts/voices/upload.ts --local   (index only, from the local files, no upload)
 */
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import voiceFilesJson from '../../src/content/voiceFiles.json';
import { bundleKey, type VoiceIndex } from './bundlePlan';
import { buildBundles, voiceGroups } from './bundleFiles';
import { eachLimited, R2 } from './r2';

const BUCKET = process.env.VOICE_BUCKET ?? 'el-mapa-voices';
const LOCAL = 'assets/audio/voice';
const CACHE = 'node_modules/.cache/el-mapa-voices';
const INDEX = 'src/content/voiceIndex.json';
const PARALLEL = 4;

const names = [...new Set(Object.values(voiceFilesJson as Record<string, string>))].sort();
const local = (name: string) => join(LOCAL, `${name}.mp3`);
const cached = (name: string) => join(CACHE, `${name}.mp3`);

if (process.argv.includes('--local')) {
  const missing = names.filter((n) => !existsSync(local(n)));
  if (missing.length > 0) throw new Error(`${missing.length} voice files are not in ${LOCAL}.`);
  const index = await buildBundles(
    names.map((file) => ({ file, bytes: statSync(local(file)).size })),
    voiceGroups(),
    (file) => Promise.resolve(readFileSync(local(file))),
    () => Promise.resolve(),
  );
  writeFileSync(INDEX, `${JSON.stringify(index)}\n`);
  console.log(`Wrote ${INDEX} (${index.bundles.length} bundles). Nothing was uploaded.`);
  process.exit(0);
}

const r2 = await R2.open(BUCKET);
await r2.ensureBucket();

// 1. Files that are only in the bucket (a fresh copy of the repository): cut them out of
// the bundles of the last index, once, into the cache.
mkdirSync(CACHE, { recursive: true });
const last = (
  existsSync(INDEX) ? JSON.parse(readFileSync(INDEX, 'utf8')) : null
) as VoiceIndex | null;
const toGet = names.filter((n) => !existsSync(local(n)) && !existsSync(cached(n)));
const byBundle = new Map<number, string[]>();
const lost: string[] = [];
for (const name of toGet) {
  const place = last?.files[name];
  if (!place) lost.push(name);
  else byBundle.set(place[0], [...(byBundle.get(place[0]) ?? []), name]);
}
await eachLimited([...byBundle.keys()], PARALLEL, async (b) => {
  const data = await r2.get(bundleKey(last?.bundles[b] ?? ''));
  for (const name of byBundle.get(b) ?? []) {
    const [, start, length] = last?.files[name] ?? [0, 0, 0];
    if (data) writeFileSync(cached(name), data.subarray(start, start + length));
    else lost.push(name);
  }
});
if (lost.length > 0) {
  throw new Error(
    `${lost.length} voice files are nowhere, for example ${lost[0]}. Run "npm run voices".`,
  );
}
const pathOf = (name: string) => (existsSync(local(name)) ? local(name) : cached(name));

// 2. The bundles. Only the new ones go to the bucket.
const bundles = await r2.list('vb/');
let newBundles = 0;
const index = await buildBundles(
  names.map((file) => ({ file, bytes: statSync(pathOf(file)).size })),
  voiceGroups(),
  (file) => Promise.resolve(readFileSync(pathOf(file))),
  async (bundle, data) => {
    const key = bundleKey(bundle.path);
    if (bundles.has(key)) return;
    await r2.put(key, data, 'application/octet-stream');
    newBundles += 1;
  },
);
console.log(`bundles: ${newBundles} sent, ${index.bundles.length} in all.`);

// 3. The index.
writeFileSync(INDEX, `${JSON.stringify(index)}\n`);
console.log(`Wrote ${INDEX}. Commit it with src/content/voiceFiles.json.`);
