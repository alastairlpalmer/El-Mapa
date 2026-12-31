import type { Said } from '@/talk/talk';
import { TALK_COPY as C } from '@/talk/talkCopy';
import { AudioButtons } from '@/ui/components/AudioButtons';
import { characterName } from '@/ui/contentLookup';

/** Everything that was said, to read and hear again. */
export function TalkLog({ log, who }: { log: readonly Said[]; who: string }) {
  return (
    <ol className="talk-log">
      {log.map((said, i) => (
        <li key={i} className="talk-log__line" data-by={said.by}>
          <AudioButtons
            sound={{ speak: said.es, ...(said.by === 'person' ? { speaker: who } : {}) }}
            size="small"
            labelSuffix={said.es}
          />
          <p>
            <span className="visually-hidden">
              {said.by === 'person' ? characterName(who) : C.you}:{' '}
            </span>
            <span lang="es">{said.es}</span>
            <small>{said.en}</small>
          </p>
        </li>
      ))}
    </ol>
  );
}
