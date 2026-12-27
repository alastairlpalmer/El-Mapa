// @vitest-environment node
import { readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { VoiceIndex } from '../../scripts/voices/bundlePlan';
import { loadContent } from '../../src/content/load';
import voiceFilesJson from '../../src/content/voiceFiles.json';
import { findVoiceFile, voiceKey, type VoiceFiles } from '../../src/content/voiceKey';
import { collectVoiceLines } from '../../src/content/voiceLines';

const voiceFiles = voiceFilesJson as VoiceFiles;
const lines = collectVoiceLines(loadContent().bundle);

describe('voiceKey and findVoiceFile', () => {
  it('ignores extra spaces, and is different for each speaker', () => {
    expect(voiceKey('a', ' uno  dos ')).toBe(voiceKey('a', 'uno dos'));
    expect(voiceKey('a', 'uno')).not.toBe(voiceKey('b', 'uno'));
  });

  it('uses the voice of the speaker first, then the narrator', () => {
    const files = { [voiceKey('', 'uno')]: 'n', [voiceKey('a', 'uno')]: 'a' };
    expect(findVoiceFile(files, 'uno', 'a')).toBe('audio/voice/a.mp3');
    expect(findVoiceFile(files, 'uno', 'b')).toBe('audio/voice/n.mp3');
    expect(findVoiceFile(files, 'dos', 'a')).toBeNull();
  });

  it('finds a line with the player name by the file with the name left out', () => {
    const files = { [voiceKey('a', 'uno :')]: 'x' };
    expect(findVoiceFile(files, 'uno Ana:', 'a', 'Ana')).toBe('audio/voice/x.mp3');
    expect(findVoiceFile(files, 'uno Ana:', 'a', '')).toBeNull();
  });
});

describe('voice files of the real content', () => {
  it('has a file for every line that the player only hears, and for every word', () => {
    // If this fails: run "npm run voices" (docs/voices.md).
    const missing = lines.filter(
      (line) => line.audioOnly && findVoiceFile(voiceFiles, line.text, line.speaker) === null,
    );
    expect(missing.map((line) => `${line.speaker}: ${line.text}`)).toEqual([]);
  });

  it('has each file of the list in the index of the bundles in R2', () => {
    // If this fails: run "scripts/voices/upload.ts" (docs/voices.md, "Storage").
    const index = JSON.parse(readFileSync('src/content/voiceIndex.json', 'utf8')) as VoiceIndex;
    const lost = Object.values(voiceFiles).filter((name) => !(name in index.files));
    expect(lost).toEqual([]);
    for (const [bundle, start, length] of Object.values(index.files)) {
      expect(start + length).toBeLessThanOrEqual(index.bytes[bundle] ?? -1);
    }
    expect(
      index.bundles.every((path) => /^audio\/vb\/[a-z0-9.-]+-[0-9a-f]{10}\.bin$/.test(path)),
    ).toBe(true);
  });

  it('leaves room on the live server for the other files of the game', () => {
    // Cloudflare Workers Free holds 20,000 files in one version. The voices are not
    // among them: they are in R2 (docs/voices.md, "Storage").
    const others = readdirSync('assets', { recursive: true, withFileTypes: true }).filter(
      (entry) => entry.isFile() && !entry.parentPath.includes('audio/voice'),
    ).length;
    // The code of the game, the index and the privacy page: about 50 files.
    expect(others + 100).toBeLessThan(18_000);
  });
});
