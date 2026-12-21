import { describe, expect, it } from 'vitest';
import { getTtsSupport, pickSpanishVoice, speak } from '@/services/tts';

const v = (lang: string, name: string, localService = true) => ({ lang, name, localService });

describe('pickSpanishVoice', () => {
  it('returns null when there is no Spanish voice', () => {
    expect(pickSpanishVoice([v('en-GB', 'Daniel'), v('fr-FR', 'Amelie')])).toBeNull();
    expect(pickSpanishVoice([])).toBeNull();
  });

  it('prefers a voice from Spain to other Spanish voices', () => {
    const voices = [v('es-MX', 'Paulina'), v('es-US', 'Google español'), v('es-ES', 'Monica')];
    expect(pickSpanishVoice(voices)?.name).toBe('Monica');
  });

  it('accepts the underscore form of the language code', () => {
    expect(pickSpanishVoice([v('es_ES', 'Android voice')])?.name).toBe('Android voice');
  });

  it('prefers a higher-quality voice of the same language', () => {
    const voices = [v('es-ES', 'Jorge'), v('es-ES', 'Microsoft Elvira Online (Natural)', false)];
    expect(pickSpanishVoice(voices)?.name).toContain('Natural');
  });

  it('uses another Spanish voice when Spain is not available', () => {
    expect(pickSpanishVoice([v('en-US', 'Alex'), v('es-MX', 'Paulina')])?.name).toBe('Paulina');
  });
});

describe('without browser speech', () => {
  it('reports that speech is not supported and does not throw', async () => {
    expect(await getTtsSupport()).toBe('unsupported');
    expect(await speak('texto')).toBe(false);
  });
});
