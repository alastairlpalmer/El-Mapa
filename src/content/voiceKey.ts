/**
 * Names of the voice files. The generator (scripts/voices) and the game use the
 * same key, so a line finds its file with no path in the content.
 */

/** cyrb53: a short, stable hash. Not for security. */
function hash(text: string): string {
  let a = 0xdeadbeef;
  let b = 0x41c6ce57;
  for (let i = 0; i < text.length; i += 1) {
    const code = text.charCodeAt(i);
    a = Math.imul(a ^ code, 2654435761);
    b = Math.imul(b ^ code, 1597334677);
  }
  a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909);
  b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909);
  return (4294967296 * (2097151 & b) + (a >>> 0)).toString(36);
}

/** The key of one text for one speaker. '' = the narrator (words and answers). */
export function voiceKey(speaker: string, text: string): string {
  return hash(`${speaker}|${text.normalize('NFC').trim().replace(/\s+/g, ' ')}`);
}

/** Key -> file name (no folder, no extension). */
export type VoiceFiles = Readonly<Record<string, string>>;

/**
 * The voice file of a text, or null. First the voice of the speaker, then the narrator.
 * A line with the player's name has a file with the name left out.
 */
export function findVoiceFile(
  files: VoiceFiles,
  text: string,
  speaker = '',
  playerName = '',
): string | null {
  const texts = [text];
  if (playerName !== '' && text.includes(playerName)) texts.push(text.replaceAll(playerName, ''));
  for (const candidate of texts) {
    const file = files[voiceKey(speaker, candidate)] ?? files[voiceKey('', candidate)];
    if (file) return `audio/voice/${file}.mp3`;
  }
  return null;
}
