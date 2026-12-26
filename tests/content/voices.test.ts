// @vitest-environment node
import { existsSync, readdirSync, statSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { planBundles } from '../../scripts/voices/bundlePlan';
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

  it('has each file of the list on disk', () => {
    const lost = Object.values(voiceFiles).filter(
      (name) => !existsSync(`assets/audio/voice/${name}.mp3`),
    );
    expect(lost).toEqual([]);
  });

  it('leaves room on the live server for the other files of the game', () => {
    // Cloudflare Workers Free holds 20,000 files in one version. The build puts the
    // voice files in bundles (scripts/voices/bundle.ts). See docs/voices.md, "Limits".
    const groupOf = new Map<string, string>();
    for (const line of lines) {
      const file = findVoiceFile(voiceFiles, line.text, line.speaker)?.slice(12, -4);
      if (file && !groupOf.has(file)) groupOf.set(file, line.group);
    }
    const sizes = readdirSync('assets/audio/voice').map((name) => ({
      file: name.slice(0, -4),
      bytes: statSync(`assets/audio/voice/${name}`).size,
    }));
    const others = readdirSync('assets', { recursive: true, withFileTypes: true }).filter(
      (entry) => entry.isFile() && !entry.parentPath.includes('audio/voice'),
    ).length;
    // The code of the game, the index and the privacy page: about 50 files.
    expect(planBundles(sizes, groupOf).length + others + 100).toBeLessThan(18_000);
  });
});
