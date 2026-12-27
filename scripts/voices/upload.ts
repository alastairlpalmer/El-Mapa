/**
 * Puts the voices in the R2 bucket of the live game, and writes the index that the
 * game reads (src/content/voiceIndex.json). Run it after "npm run voices". See
 * docs/voices.md, "Storage".
 *
 * 1. Each voice file of src/content/voiceFiles.json goes to "voice/<name>.mp3" (once).
 * 2. The files are packed in bundles by quest; each new bundle goes to "vb/<name>.bin".
 * 3. The index of the bundles goes to src/content/voiceIndex.json (commit it).
 *
 * A file that is not in assets/audio/voice is read from the bucket, so a fresh copy of
 * the repository also works. New voice files do not go into Git (.gitignore).
 *
 * Usage: NODE_USE_ENV_PROXY=1 npx tsx scripts/voices/upload.ts
 *        npx tsx scripts/voices/upload.ts --local   (index only, from the local files, no upload)
 */
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import voiceFilesJson from '../../src/content/voiceFiles.json';
import { bundleKey } from './bundlePlan';
import { buildBundles, voiceGroups } from './bundleFiles';
import { eachLimited, R2 } from './r2';

const BUCKET = process.env.VOICE_BUCKET ?? 'el-mapa-voices';
const LOCAL = 'assets/audio/voice';
const CACHE = 'node_modules/.cache/el-mapa-voices';
const INDEX = 'src/content/voiceIndex.json';
const PARALLEL = 8;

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

// 1. The single files: the source for later bundles.
const remote = await r2.list('voice/');
const toSend = names.filter((n) => !remote.has(`voice/${n}.mp3`) && existsSync(local(n)));
let sent = 0;
await eachLimited(toSend, PARALLEL, async (name) => {
  await r2.put(`voice/${name}.mp3`, readFileSync(local(name)), 'audio/mpeg');
  sent += 1;
  if (sent % 500 === 0) console.log(`  voice files: ${sent} of ${toSend.length}`);
});
console.log(`voice files: ${toSend.length} sent, ${names.length} in all.`);

// Files that are only in the bucket: read them once into the cache.
mkdirSync(CACHE, { recursive: true });
const lost: string[] = [];
const toGet = names.filter((n) => !existsSync(local(n)) && !existsSync(cached(n)));
await eachLimited(toGet, PARALLEL, async (name) => {
  const data = await r2.get(`voice/${name}.mp3`);
  if (data) writeFileSync(cached(name), data);
  else lost.push(name);
});
if (lost.length > 0) {
  throw new Error(
    `${lost.length} voice files are nowhere, for example ${lost[0]}. Run "npm run voices".`,
  );
}
const pathOf = (name: string) => (existsSync(local(name)) ? local(name) : cached(name));

// 2. The bundles.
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
