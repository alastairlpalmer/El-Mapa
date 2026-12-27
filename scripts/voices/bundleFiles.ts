/**
 * Makes the voice bundles: the groups come from the content, the bytes from the files.
 * Used by scripts/voices/upload.ts. See docs/voices.md, "Storage".
 */
import { createHash } from 'node:crypto';
import { loadContent } from '../../src/content/load';
import voiceFilesJson from '../../src/content/voiceFiles.json';
import { findVoiceFile, type VoiceFiles } from '../../src/content/voiceKey';
import { collectVoiceLines } from '../../src/content/voiceLines';
import { planBundles, type VoiceFileSize, type VoiceIndex } from './bundlePlan';

const FILE = /^audio\/voice\/(.+)\.mp3$/;

/** File -> group of the first line that uses it, in content order. */
export function voiceGroups(): Map<string, string> {
  const groupOf = new Map<string, string>();
  for (const line of collectVoiceLines(loadContent({ checkAssets: false }).bundle)) {
    const path = findVoiceFile(voiceFilesJson as VoiceFiles, line.text, line.speaker);
    const file = path ? FILE.exec(path)?.[1] : undefined;
    if (file && !groupOf.has(file)) groupOf.set(file, line.group);
  }
  return groupOf;
}

export interface BuiltBundle {
  /** "audio/vb/<name>-<hash>.bin" */
  path: string;
  files: VoiceFileSize[];
}

/**
 * The bundles and the index. `read` gives the bytes of one file. The name of a bundle
 * holds a hash of its content, so a new index never reads an old bundle.
 */
export async function buildBundles(
  files: readonly VoiceFileSize[],
  groupOf: ReadonlyMap<string, string>,
  read: (file: string) => Promise<Buffer>,
  onBundle: (bundle: BuiltBundle, data: Buffer) => Promise<void>,
): Promise<VoiceIndex> {
  const index: VoiceIndex = { bundles: [], bytes: [], files: {} };
  for (const bundle of planBundles(files, groupOf)) {
    const parts = await Promise.all(bundle.files.map(({ file }) => read(file)));
    const data = Buffer.concat(parts);
    const hash = createHash('sha256').update(data).digest('hex').slice(0, 10);
    const path = `audio/vb/${bundle.name}-${hash}.bin`;
    let offset = 0;
    bundle.files.forEach(({ file }, i) => {
      const length = parts[i]?.length ?? 0;
      index.files[file] = [index.bundles.length, offset, length];
      offset += length;
    });
    index.bundles.push(path);
    index.bytes.push(data.length);
    await onBundle({ path, files: bundle.files }, data);
  }
  return index;
}
