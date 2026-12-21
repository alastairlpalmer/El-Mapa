/**
 * Text templates used in content files. Browser-safe (no node imports).
 *
 * Spanish text may hold:
 *   {playerName}            the player's name
 *   {g:masculine|feminine}  one of two forms, chosen by the player's address-form setting
 *
 * English text may hold:
 *   {playerName}
 *   {newWordCount}          number of new words in the session (session summary)
 */

export type AddressForm = 'm' | 'f';
export type TemplateLanguage = 'es' | 'en';

const ES_PLACEHOLDER = /^(?:playerName|g:[^{}|]+\|[^{}|]+)$/;
const EN_PLACEHOLDER = /^(?:playerName|newWordCount)$/;

/** Returns one message per template problem. An empty list means the text is valid. */
export function templateErrors(text: string, language: TemplateLanguage): string[] {
  const errors: string[] = [];
  const allowed = language === 'es' ? ES_PLACEHOLDER : EN_PLACEHOLDER;
  const allowedList =
    language === 'es'
      ? '{playerName} and {g:masculine|feminine}'
      : '{playerName} and {newWordCount}';
  let i = 0;
  while (i < text.length) {
    const ch = text[i];
    if (ch === '}') {
      errors.push(`"}" without a matching "{" at position ${i}`);
      i += 1;
      continue;
    }
    if (ch !== '{') {
      i += 1;
      continue;
    }
    const close = text.indexOf('}', i + 1);
    const nextOpen = text.indexOf('{', i + 1);
    if (close === -1 || (nextOpen !== -1 && nextOpen < close)) {
      errors.push(`"{" without a matching "}" at position ${i}`);
      i += 1;
      continue;
    }
    const inner = text.slice(i + 1, close);
    if (!allowed.test(inner)) {
      errors.push(`unknown or malformed placeholder "{${inner}}" (allowed: ${allowedList})`);
    }
    i = close + 1;
  }
  return errors;
}

export interface SpanishTemplateValues {
  playerName: string;
  addressForm: AddressForm;
}

/** Fills {playerName} and {g:m|f} in a Spanish text. The text must already be valid. */
export function renderSpanish(text: string, values: SpanishTemplateValues): string {
  return text.replace(/\{([^{}]*)\}/g, (whole, inner: string) => {
    if (inner === 'playerName') return values.playerName;
    if (inner.startsWith('g:')) {
      const [masculine, feminine] = inner.slice(2).split('|');
      const chosen = values.addressForm === 'm' ? masculine : feminine;
      return chosen ?? whole;
    }
    return whole;
  });
}

export interface EnglishTemplateValues {
  playerName?: string;
  newWordCount?: number;
}

/** Fills {playerName} and {newWordCount} in an English text. */
export function renderEnglish(text: string, values: EnglishTemplateValues): string {
  return text.replace(/\{([^{}]*)\}/g, (whole, inner: string) => {
    if (inner === 'playerName' && values.playerName !== undefined) return values.playerName;
    if (inner === 'newWordCount' && values.newWordCount !== undefined) {
      return String(values.newWordCount);
    }
    return whole;
  });
}
