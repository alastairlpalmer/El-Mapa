import { Fragment, useState } from 'react';
import type { WordToken } from '@/engine/dialogue';
import { AudioButtons } from '@/ui/components/AudioButtons';

export interface TokenTextProps {
  tokens: readonly WordToken[];
  /** Words in bold: the new words of this beat. */
  boldWordIds?: readonly string[];
  /** The player tapped a word that has a vocabulary id. */
  onLookup?: (wordId: string) => void;
  className?: string;
}

/**
 * A Spanish line. Each word with a meaning is a button. A tap opens a small
 * popover with the phrase, its sound and its English (screens.md S4).
 */
export function TokenText({ tokens, boldWordIds = [], onLookup, className }: TokenTextProps) {
  const [open, setOpen] = useState<number | null>(null);
  const openMeaning = open === null ? null : tokens.find((t) => t.meaning?.chunk === open)?.meaning;

  return (
    <span className={`token-text ${className ?? ''}`}>
      <span lang="es">
        {tokens.map((token, i) => {
          const meaning = token.meaning;
          const bold = meaning?.wordId ? boldWordIds.includes(meaning.wordId) : false;
          const space = i > 0 ? ' ' : '';
          if (!meaning) {
            return (
              <Fragment key={i}>
                {space}
                <span className="token-text__word">
                  {token.lead}
                  {token.text}
                  {token.trail}
                </span>
              </Fragment>
            );
          }
          return (
            <Fragment key={i}>
              {space}
              <span className="token-text__word">
                {token.lead}
                <button
                  type="button"
                  className={`token${bold ? ' token--new' : ''}${open === meaning.chunk ? ' token--open' : ''}`}
                  aria-expanded={open === meaning.chunk}
                  onClick={() => {
                    const next = open === meaning.chunk ? null : meaning.chunk;
                    setOpen(next);
                    if (next !== null && meaning.wordId) onLookup?.(meaning.wordId);
                  }}
                >
                  {token.text}
                </button>
                {token.trail}
              </span>
            </Fragment>
          );
        })}
      </span>
      {openMeaning && (
        <span className="token-popover" role="note">
          <span className="token-popover__es" lang="es">
            {openMeaning.phrase}
          </span>
          <AudioButtons sound={{ speak: openMeaning.phrase }} size="small" />
          <span className="token-popover__en">{openMeaning.en}</span>
        </span>
      )}
    </span>
  );
}
