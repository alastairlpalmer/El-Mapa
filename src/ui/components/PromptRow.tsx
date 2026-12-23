import type { PromptView } from '@/engine/questRunner';
import type { CharacterMood } from '@/scenes/types';
import { AudioButtons } from '@/ui/components/AudioButtons';
import { Portrait } from '@/ui/components/Portrait';
import { TokenText } from '@/ui/components/TokenText';
import { characterName } from '@/ui/contentLookup';
import { COPY } from '@/ui/copy';
import { Icon } from '@/ui/icons';

export interface PromptRowProps {
  prompt: PromptView;
  boldWordIds?: readonly string[];
  onLookup?: (wordId: string) => void;
  /** The face of the speaker after an answer. */
  mood?: CharacterMood | null;
}

/** Speaker name, the Spanish line, the English line, and the audio buttons (screens.md S5). */
export function PromptRow({ prompt, boldWordIds, onLookup, mood }: PromptRowProps) {
  const name = characterName(prompt.speaker);
  return (
    <div className="prompt" data-speaker={prompt.speaker}>
      <Portrait speaker={prompt.speaker} mood={mood} />
      <div className="prompt__head">
        <span className="prompt__speaker">{name}</span>
        <AudioButtons sound={prompt} />
      </div>
      {prompt.textHidden ? (
        <p className="prompt__listen">
          <Icon name="note" />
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
