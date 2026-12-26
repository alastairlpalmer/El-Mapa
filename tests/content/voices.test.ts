// @vitest-environment node
import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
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
    // Cloudflare Workers Free holds 20,000 files in one version. See docs/voices.md.
    expect(Object.keys(voiceFiles).length).toBeLessThan(18_000);
  });
});
