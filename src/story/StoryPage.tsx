import { useEffect, useMemo, useState } from 'react';
import { getContent, indexContent } from '@/content';
import { renderLetter } from '@/engine/dialogue';
import { letterView } from '@/engine/questRunner';
import { useGameStore } from '@/store/gameStore';
import { buildStory, type StoryPart } from '@/story/story';
import { STORY_COPY } from '@/story/storyCopy';
import { assetUrl } from '@/ui/asset';
import { stopSpanish } from '@/ui/audio';
import { regionPicture, stopPicture } from '@/ui/bookArt';
import { LetterPaper } from '@/ui/components/LetterPaper';
import { characterName } from '@/ui/contentLookup';
import { COPY } from '@/ui/copy';
import { Icon } from '@/ui/icons';
import './story.css';

const C = STORY_COPY.story;

/** The story so far: one short part for each finished chapter and favour, with Rosa's letters. */
export function StoryPage() {
  const questProgress = useGameStore((s) => s.questProgress);
  const story = useMemo(() => buildStory(getContent().bundle, questProgress), [questProgress]);
  return (
    <>
      <p className="book__help">{C.help}</p>
      {story.more && (
        <p className="story-empty" data-testid="story-next">
          {C.nextPage}
        </p>
      )}
      {story.regions.map((region) => (
        <section key={region.zone} aria-labelledby={`story-${region.zone}`}>
          <h3 className="book__subhead" id={`story-${region.zone}`} lang="es">
            {region.name.es}
          </h3>
          <ol className="story-parts">
            {region.parts.map((part) => (
              <Part key={part.questId} part={part} zone={region.zone} />
            ))}
          </ol>
        </section>
      ))}
    </>
  );
}

function Part({ part, zone }: { part: StoryPart; zone: number }) {
  return (
    <li className="story-part" data-quest={part.questId}>
      <img
        className="story-part__picture"
        src={assetUrl(stopPicture(part.place) ?? regionPicture(zone))}
        alt=""
        width={192}
        height={144}
        loading="lazy"
      />
      <div className="story-part__words">
        <h4 className="story-part__title">
          <span lang="es">{part.title.es}</span>
          {part.favour && <span className="story-part__kind">{C.favour}</span>}
        </h4>
        <p className="story-part__text">{part.text}</p>
      </div>
      {part.letterIds.map((id) => (
        <KeptLetter key={id} letterId={id} />
      ))}
    </li>
  );
}

/** A letter from a finished quest. The text comes from the quest content. */
function KeptLetter({ letterId }: { letterId: string }) {
  const profile = useGameStore((s) => s.profile);
  const [open, setOpen] = useState(false);
  const [english, setEnglish] = useState(false);
  // The voice stops when the letter or the book closes.
  useEffect(() => (open ? stopSpanish : undefined), [open]);

  const letter = indexContent().letters.get(letterId);
  if (!letter) return null;
  const rendered = renderLetter(letter, {
    playerName: profile?.playerName ?? '',
    addressForm: profile?.addressForm ?? 'm',
  });
  return (
    <div className="story-letter">
      <div className="story-letter__actions">
        <button
          type="button"
          className="button button--quiet button--small"
          aria-expanded={open}
          onClick={() => setOpen(!open)}
        >
          <Icon name="message" />
          {open ? C.closeLetter : C.readLetter(characterName(letter.from))}
        </button>
        {open && (
          <button
            type="button"
            className="button button--quiet button--small"
            aria-pressed={english}
            onClick={() => setEnglish(!english)}
          >
            {english ? COPY.dock.hideEnglish : COPY.dock.english}
          </button>
        )}
      </div>
      {open && (
        <LetterPaper
          letter={letterView(rendered, letterId, rendered.lines.length, english, [])}
          currentLine={null}
          showEnglish={english}
          // A look back is not practice: it does not change the word.
          onLookup={() => undefined}
        />
      )}
    </div>
  );
}
