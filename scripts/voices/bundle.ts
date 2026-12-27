/**
 * Runs after "vite build" (vite.config.ts). The voice bundles live in the R2 bucket of
 * the live game (scripts/voices/upload.ts), so the build only:
 *
 * - writes dist/audio/voice-index.json from src/content/voiceIndex.json;
 * - removes the single voice files from dist (the game reads the bundles), except in the
 *   "e2e" build: there no Worker serves the bundles, so the game reads the single files;
 * - lists the bundles for "Download all files";
 * - checks the Cloudflare file limit.
 *
 * Usage: tsx scripts/voices/bundle.ts <dist folder> [mode]
 */
import { existsSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import type { VoiceIndex } from './bundlePlan';

/** Cloudflare Workers Free: 20,000 files in one version. Keep room for new art. */
const MAX_DEPLOYED_FILES = 18_000;
const FILE = /^audio\/voice\/.+\.mp3$/;

const dist = process.argv[2] ?? 'dist';
const mode = process.argv[3] ?? 'production';
const index = JSON.parse(readFileSync('src/content/voiceIndex.json', 'utf8')) as VoiceIndex;

writeFileSync(join(dist, 'audio', 'voice-index.json'), JSON.stringify(index));
const voiceDir = join(dist, 'audio', 'voice');
if (mode !== 'e2e' && existsSync(voiceDir)) rmSync(voiceDir, { recursive: true });

// "Download all files" (src/app/offlineFiles.ts) gets the bundles and the index.
const offlinePath = join(dist, 'offline-files.json');
if (existsSync(offlinePath)) {
  const offline = JSON.parse(readFileSync(offlinePath, 'utf8')) as { files: string[] };
  const others = offline.files.filter((file) => !FILE.test(file));
  const list = [...others, ...index.bundles, 'audio/voice-index.json'].sort();
  const bytes =
    others.reduce(
      (sum, file) => sum + (existsSync(join(dist, file)) ? statSync(join(dist, file)).size : 0),
      0,
    ) +
    index.bytes.reduce((sum, n) => sum + n, 0) +
    statSync(join(dist, 'audio', 'voice-index.json')).size;
  writeFileSync(offlinePath, JSON.stringify({ bytes, files: list }));
}

const deployed = readdirSync(dist, { recursive: true, withFileTypes: true }).filter((e) =>
  e.isFile(),
).length;
console.log(
  `voice bundles: ${Object.keys(index.files).length} voice files in ${index.bundles.length} bundles (in R2). ${deployed} files in the build.`,
);
if (mode !== 'e2e' && deployed > MAX_DEPLOYED_FILES) {
  console.error(`The build has more than ${MAX_DEPLOYED_FILES} files. Cloudflare allows 20,000.`);
  process.exit(1);
}
