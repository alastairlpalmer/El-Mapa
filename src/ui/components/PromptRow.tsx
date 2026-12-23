import type { PromptView } from '@/engine/questRunner';
import { AudioButtons } from '@/ui/components/AudioButtons';
import { TokenText } from '@/ui/components/TokenText';
import { characterName } from '@/ui/contentLookup';
import { COPY } from '@/ui/copy';

export interface PromptRowProps {
  prompt: PromptView;
  boldWordIds?: readonly string[];
  onLookup?: (wordId: string) => void;
}

/** Speaker name, the Spanish line, the English line, and the audio buttons (screens.md S5). */
export function PromptRow({ prompt, boldWordIds, onLookup }: PromptRowProps) {
  const name = characterName(prompt.speaker);
  return (
    <div className="prompt" data-speaker={prompt.speaker}>
      <div className="prompt__head">
        <span className="prompt__speaker">{name}</span>
        <AudioButtons sound={prompt} />
      </div>
      {prompt.textHidden ? (
        <p className="prompt__listen">
          <span aria-hidden="true">♪ </span>
          {COPY.dock.listen}
        </p>
      ) : (
        <p className="prompt__es">
          <span className="visually-hidden">{name}: </span>
          {prompt.tokens.length > 0 ? (
            <TokenText tokens={prompt.tokens} boldWordIds={boldWordIds} onLookup={onLookup} />
          ) : (
            <span lang="es">{prompt.es}</span>
          )}
        </p>
      )}
      {prompt.en && <p className="prompt__en">{prompt.en}</p>}
    </div>
  );
}
