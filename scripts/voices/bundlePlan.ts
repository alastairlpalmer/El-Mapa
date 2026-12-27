/**
 * Plans the voice bundles. Cloudflare Workers Free serves at most 20,000 files in one
 * version, so the build packs the voice files into bundles (docs/voices.md, "Limits").
 * Pure: no file access. scripts/voices/bundle.ts writes the files.
 */

/** Size of one bundle. Small, so that the first sound starts fast on a phone. */
export const BUNDLE_BYTES = 400_000;

export interface VoiceFileSize {
  /** File name with no folder and no extension. */
  file: string;
  bytes: number;
}

export interface PlannedBundle {
  /** Name with no content hash, e.g. "z1.v1-desayuno-0". */
  name: string;
  files: VoiceFileSize[];
}

/** A group name that is safe in a file name. */
export function bundleSlug(group: string): string {
  return group.toLowerCase().replace(/[^a-z0-9.-]+/g, '-');
}

/**
 * Puts each file in the bundle of its group. `groupOf` gives the group of a file, in the
 * order of the content: a file of no group goes in "misc". The order is fixed, so a new
 * pack changes only its own bundles, and the player does not download the others again.
 */
export function planBundles(
  files: readonly VoiceFileSize[],
  groupOf: ReadonlyMap<string, string>,
  maxBytes = BUNDLE_BYTES,
): PlannedBundle[] {
  const order = new Map<string, number>();
  for (const group of groupOf.values()) if (!order.has(group)) order.set(group, order.size);
  const groups = new Map<string, VoiceFileSize[]>();
  for (const file of files) {
    const group = groupOf.get(file.file) ?? 'misc';
    groups.set(group, [...(groups.get(group) ?? []), file]);
  }
  const rank = (group: string) => order.get(group) ?? Number.MAX_SAFE_INTEGER;
  const names = [...groups.keys()].sort((a, b) => rank(a) - rank(b) || a.localeCompare(b));

  const bundles: PlannedBundle[] = [];
  for (const group of names) {
    const sorted = [...(groups.get(group) ?? [])].sort((a, b) => a.file.localeCompare(b.file));
    let part: VoiceFileSize[] = [];
    let bytes = 0;
    let count = 0;
    const close = () => {
      bundles.push({ name: `${bundleSlug(group)}-${count}`, files: part });
      count += 1;
      part = [];
      bytes = 0;
    };
    for (const file of sorted) {
      if (part.length > 0 && bytes + file.bytes > maxBytes) close();
      part.push(file);
      bytes += file.bytes;
    }
    if (part.length > 0) close();
  }
  return bundles;
}

/** The index that the game reads (src/services/voiceBundles.ts). */
export interface VoiceIndex {
  /** Bundle paths below the public folder: "audio/vb/<name>-<hash>.bin". */
  bundles: string[];
  /** The size of each bundle in bytes, for "Download all files". */
  bytes: number[];
  /** File name -> [bundle number, first byte, length]. */
  files: Record<string, [number, number, number]>;
}

/** The R2 key of a bundle path: "audio/vb/x.bin" -> "vb/x.bin". */
export const bundleKey = (path: string): string => path.replace(/^audio\//, '');
