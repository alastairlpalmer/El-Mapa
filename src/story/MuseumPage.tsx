import { Fragment } from 'react';
import { getContent } from '@/content';
import { useGameStore } from '@/store/gameStore';
import { givers, type Giver } from '@/story/story';
import { STORY_COPY } from '@/story/storyCopy';
import { assetUrl } from '@/ui/asset';
import { bookContent } from '@/ui/contentLookup';
import { COPY } from '@/ui/copy';
import { Icon } from '@/ui/icons';
import './story.css';

const C = COPY.book;
const M = STORY_COPY.museum;

/** Postcards and tool cards. In the open regions, a closed frame waits for each one to come. */
export function MuseumPage() {
  const openZones = useGameStore((s) => s.openZones);
  const collectibles = useGameStore((s) => s.collectibles);
  const content = bookContent();
  const has = (kind: string, id: string) =>
    collectibles.some((c) => c.kind === kind && c.itemId === id);
  const postcards = content.postcards.filter((p) => has('postcard', p.id));
  const cards = content.toolCards.filter((t) => t.status === 'ready' && has('tool_card', t.id));

  // Only what a quest of an open region gives, and nothing that is not ready.
  const waiting = (kind: 'postcard' | 'tool_card', ready: (id: string) => boolean) =>
    givers(getContent().bundle, kind).filter(
      (g) => openZones.includes(g.zone) && ready(g.itemId) && !has(kind, g.itemId),
    );
  const closedPostcards = waiting('postcard', (id) => content.postcards.some((p) => p.id === id));
  const closedCards = waiting('tool_card', (id) =>
    content.toolCards.some((t) => t.id === id && t.status === 'ready'),
  );

  return (
    <>
      <Head title={C.postcards} have={postcards.length} closed={closedPostcards.length} />
      {postcards.length === 0 && <p className="book__help">{C.noPostcards}</p>}
      <ul className="book__cards book__cards--postcards">
        {postcards.map((p) => (
          <li key={p.id} className="postcard" data-postcard={p.id}>
            {p.image && (
              <img
                className="postcard__picture"
                src={assetUrl(p.image)}
                alt=""
                width={640}
                height={400}
                loading="lazy"
              />
            )}
            <p className="postcard__title">
              <span lang="es">{p.title.es}</span>
              {p.title.en !== p.title.es && ` · ${p.title.en}`}
            </p>
            <p>{p.fact.en}</p>
            <p className="book__small">
              {C.source}:{' '}
              {p.sources.map((url, i) => (
                <Fragment key={url}>
                  {i > 0 && ', '}
                  <a href={url} target="_blank" rel="noreferrer">
                    {new URL(url).hostname}
                  </a>
                </Fragment>
              ))}
            </p>
          </li>
        ))}
      </ul>
      <Closed kind="postcards" items={closedPostcards} />
      <Head title={C.toolCards} have={cards.length} closed={closedCards.length} />
      {cards.length === 0 && <p className="book__help">{C.noToolCards}</p>}
      <ul className="book__cards">
        {cards.map((card) => (
          <li key={card.id} className="tool-card" data-tool-card={card.id}>
            <p className="postcard__title">{card.title.en}</p>
            <p>{card.summary}</p>
            <ul className="tool-card__examples">
              {(card.examples ?? []).map((ex) => (
                <li key={ex.es}>
                  <span lang="es">{ex.es}</span> · {ex.en}
                </li>
              ))}
            </ul>
          </li>
        ))}
      </ul>
      <Closed kind="cards" items={closedCards} />
    </>
  );
}

function Head({ title, have, closed }: { title: string; have: number; closed: number }) {
  return (
    <div className="museum-head">
      <h3 className="book__subhead">{title}</h3>
      <span className="museum-head__count">{M.count(have, have + closed)}</span>
    </div>
  );
}

/** Frames with no picture: only the quest that gives each one. */
function Closed({ kind, items }: { kind: 'postcards' | 'cards'; items: readonly Giver[] }) {
  if (items.length === 0) return null;
  return (
    <ul className={`museum-closed museum-closed--${kind}`} data-testid={`closed-${kind}`}>
      {items.map((item) => (
        <li key={item.itemId} className="museum-frame">
          <Icon name="lock" />
          <span>{M.waits}</span>
          <span lang="es">{item.title.es}</span>
        </li>
      ))}
    </ul>
  );
}
