import type { LetterView } from '@/engine/questRunner';
import { AudioButtons } from '@/ui/components/AudioButtons';
import { TokenText } from '@/ui/components/TokenText';
import { COPY } from '@/ui/copy';

export interface LetterPaperProps {
  letter: LetterView;
  /** The line that appeared last (it gets the reading mark). null = all lines are read. */
  currentLine: number | null;
  showEnglish: boolean;
  onLookup: (wordId: string) => void;
}

/** Rosa's letter on paper. Every word is a button (screens.md S4). */
export function LetterPaper({ letter, currentLine, showEnglish, onLookup }: LetterPaperProps) {
  const current = currentLine === null ? null : letter.lines[currentLine];
  const sound = { speak: (current ?? letter).speak, speaker: letter.from };
  const hidden = letter.totalLines - letter.lines.length;
  return (
    <article className="letter" aria-label={COPY.dock.letterName}>
      <span className="letter__seal" aria-hidden="true" />
      <div className="letter__lines">
        {letter.lines.map((line, i) => (
          <p
            key={i}
            className={`letter__line${i === currentLine ? ' letter__line--now' : ''}`}
            data-line={i}
          >
            <span className="visually-hidden" lang="es">
              {line.es}
            </span>
            <TokenText tokens={line.tokens} boldWordIds={line.newWordIds} onLookup={onLookup} />
            {showEnglish && line.en && <span className="letter__en">{line.en}</span>}
          </p>
        ))}
        {Array.from({ length: hidden }, (_, i) => (
          <p key={`hidden-${i}`} className="letter__line letter__line--hidden" aria-hidden="true" />
        ))}
      </div>
      <div className="letter__controls">
        <AudioButtons sound={sound} />
      </div>
    </article>
  );
}
