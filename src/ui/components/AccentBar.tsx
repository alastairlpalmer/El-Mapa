import type { RefObject } from 'react';
import { COPY } from '@/ui/copy';

const KEYS = ['á', 'é', 'í', 'ó', 'ú', 'ñ', 'ü', '¿', '¡'] as const;

export interface AccentBarProps {
  inputRef: RefObject<HTMLInputElement | null>;
  /** Called with the new value after an insert. */
  onInsert: (value: string) => void;
  disabled?: boolean;
}

/** Inserts `text` at the caret of `input`, or over the selection. Returns the new value. */
export function insertAtCaret(input: HTMLInputElement, text: string): string {
  const start = input.selectionStart ?? input.value.length;
  const end = input.selectionEnd ?? start;
  const upper = start === 0 && /[a-zñü]/i.test(text);
  const char = upper ? text.toUpperCase() : text;
  const value = input.value.slice(0, start) + char + input.value.slice(end);
  const caret = start + char.length;
  requestAnimationFrame(() => input.setSelectionRange(caret, caret));
  return value;
}

/**
 * Typing help on a desktop keyboard: `'a` → á, `'n` or `~n` → ñ, `"u` → ü, `'?` → ¿, `'!` → ¡.
 * Returns the new value, or null if the last two characters are not a pattern.
 */
export function composeAccent(value: string): string | null {
  const pairs: Record<string, string> = {
    "'a": 'á',
    "'e": 'é',
    "'i": 'í',
    "'o": 'ó',
    "'u": 'ú',
    "'n": 'ñ',
    '~n': 'ñ',
    '"u': 'ü',
    "'?": '¿',
    "'!": '¡',
    "''": "'",
  };
  const tail = value.slice(-2);
  const lower = tail.toLowerCase();
  const out = pairs[lower];
  if (!out) return null;
  const upper = tail[1] !== undefined && tail[1] !== tail[1].toLowerCase();
  return value.slice(0, -2) + (upper ? out.toUpperCase() : out);
}

/** The bar of Spanish letters under a Spanish input (task-components 7.1). */
export function AccentBar({ inputRef, onInsert, disabled }: AccentBarProps) {
  return (
    <div className="accent-bar" role="toolbar" aria-label={COPY.accent.bar}>
      {KEYS.map((key) => (
        <button
          key={key}
          type="button"
          className="accent-bar__key"
          lang="es"
          aria-label={COPY.accent.names[key]}
          disabled={disabled}
          // The input keeps the focus, so the phone keyboard stays open.
          onPointerDown={(event) => {
            event.preventDefault();
            const input = inputRef.current;
            if (input) onInsert(insertAtCaret(input, key));
          }}
          onKeyDown={(event) => {
            if (event.key !== 'Enter' && event.key !== ' ') return;
            event.preventDefault();
            const input = inputRef.current;
            if (!input) return;
            onInsert(insertAtCaret(input, key));
            input.focus();
          }}
        >
          {key}
        </button>
      ))}
    </div>
  );
}
