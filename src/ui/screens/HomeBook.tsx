import { Fragment, useEffect, useRef, useState } from 'react';
import { JOURNAL_AFTER } from '@/app/home';
import type { JournalPrompt } from '@/content/schema';
import type { SessionRecord } from '@/engine/contracts';
import type { QuestProgress } from '@/engine/contracts';
import { canOpenNextZone, isQuestAvailable, isQuestComplete, sideQuests } from '@/engine/unlocks';
import { zoneMapView } from '@/engine/zoneMap';
import { daysPlayed, overallAccuracy, wordsByState, type WordCounts } from '@/learner/stats';
import { useGameStore } from '@/store/gameStore';
import { assetUrl } from '@/ui/asset';
import { lessonPicture, stopPicture } from '@/ui/bookArt';
import { bookContent, questTitle } from '@/ui/contentLookup';
import { COPY } from '@/ui/copy';
import { Icon, type IconName } from '@/ui/icons';
import { PaintedMap, RegionPieces } from '@/ui/screens/BookMap';
import { JournalFeedback, LettersSection } from '@/ui/screens/WritingFeedback';
import { ZoneTravel } from '@/ui/screens/ZoneTravel';
import { useModal } from '@/ui/useModal';

const C = COPY.book;

export type BookTab = 'map' | 'gallery' | 'museum' | 'journal' | 'stats';
const TABS: BookTab[] = ['map', 'gallery', 'museum', 'journal', 'stats'];

export const BOOK_ICONS: Record<BookTab, IconName> = {
  map: 'map',
  gallery: 'picture',
  museum: 'museum',
  journal: 'journal',
  stats: 'stats',
};

const percent = (share: number) => Math.round(share * 100);

/** Rosa's book: El Mapa, El Museo, the journal and the stats (Phase 3). */
export function HomeBook({ tab, onClose }: { tab: BookTab; onClose: () => void }) {
  const [current, setCurrent] = useState<BookTab>(tab);
  const closeRef = useRef<HTMLButtonElement>(null);
  const modalRef = useRef<HTMLDivElement>(null);
  useModal(modalRef);
  useEffect(() => {
    closeRef.current?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div ref={modalRef} className="modal-backdrop modal-backdrop--centre" onClick={onClose}>
      <section
        className="book"
        role="dialog"
        aria-modal="true"
        aria-labelledby="book-title"
        onClick={(event) => event.stopPropagation()}
      >
        <header className="settings__head">
          <h2 id="book-title">{C.tabs[current]}</h2>
          <button
            ref={closeRef}
            type="button"
            className="icon-button"
            aria-label={C.close}
            onClick={onClose}
          >
            <Icon name="close" />
          </button>
        </header>
        <div className="book__tabs" role="tablist" aria-label={C.tabsLabel}>
          {TABS.map((t) => (
            <button
              key={t}
              type="button"
              role="tab"
              id={`book-tab-${t}`}
              aria-selected={t === current}
              aria-controls="book-page"
              className="book__tab"
              onClick={() => setCurrent(t)}
            >
              <Icon name={BOOK_ICONS[t]} />
              {C.tabs[t]}
            </button>
          ))}
        </div>
        <div
          key={current}
          className="book__page"
          id="book-page"
          role="tabpanel"
          tabIndex={0}
          aria-labelledby={`book-tab-${current}`}
        >
          {current === 'map' && <MapPage onPlay={onClose} />}
          {current === 'gallery' && <GalleryPage onPlay={onClose} />}
          {current === 'museum' && <MuseumPage />}
          {current === 'journal' && <JournalPage />}
          {current === 'stats' && <StatsPage />}
        </div>
      </section>
    </div>
  );
}

/** The title of the first quest that a locked lesson or favour waits for. */
function lockedBy(requires: readonly string[], questProgress: readonly QuestProgress[]) {
  const id = requires.find((r) => !isQuestComplete(r, questProgress));
  return id ? questTitle(id) : null;
}

function MapPage({ onPlay }: { onPlay: () => void }) {
  const questProgress = useGameStore((s) => s.questProgress);
  const progress = useGameStore((s) => s.progress);
  const startQuest = useGameStore((s) => s.startQuest);
  const zoneNumber = useGameStore((s) => s.zone);
  const newZone = useGameStore((s) => s.newZone);
  const openZones = useGameStore((s) => s.openZones);
  const book = bookContent();
  const zoneFile = book.zones.find((z) => z.zone === zoneNumber) ?? book.zones[0];
  if (!zoneFile) return null;
  const view = zoneMapView(zoneFile, questProgress);
  const favours = sideQuests(zoneFile, questProgress).map((f) => ({
    ...f,
    after: lockedBy(zoneFile.quests.find((q) => q.id === f.questId)?.requires ?? [], questProgress),
  }));
  const next = canOpenNextZone(
    zoneFile,
    questProgress,
    Object.values(progress),
    book.coreWordIds.get(zoneFile.zone) ?? [],
    new Date(),
  );
  const cond = next.conditions;

  return (
    <>
      {/* A new region is the next step, so it comes first. */}
      {newZone !== null && <ZoneTravel onTravelled={onPlay} />}
      <div className="map-top">
        <PaintedMap
          current={zoneFile.zone}
          pins={book.zones.map((z) => ({
            zone: z.zone,
            name: z.name.es,
            open: openZones.includes(z.zone),
          }))}
        />
        <div className="map-top__region">
          <h3 className="book__subhead" lang="es">
            {zoneFile.name.es}
          </h3>
          <RegionPieces
            zone={zoneFile.zone}
            earned={view.pieces.earned}
            total={view.pieces.total}
          />
          <p className="book__strong" data-testid="map-pieces">
            {C.pieces(view.pieces.earned, view.pieces.total)}
          </p>
          <p className="book__help">{C.mapHelp}</p>
        </div>
      </div>
      <ol className="map-stops">
        {view.stops.map((stop) => (
          <li
            key={stop.questId}
            className="map-stop"
            data-status={stop.status}
            data-quest={stop.questId}
          >
            <StopPicture picture={stopPicture(stop.place)} />
            <span className="map-stop__title">
              <span lang="es">{stop.title.es}</span>
              <span className="map-stop__en">{stop.title.en}</span>
            </span>
            {stop.status === 'locked' ? (
              <span className="map-stop__status">{C.stopStatus.locked}</span>
            ) : stop.status === 'done' ? (
              <DoneActions questId={stop.questId} onPlay={onPlay} />
            ) : (
              <button
                type="button"
                className="button button--small"
                onClick={() => {
                  onPlay();
                  void startQuest(stop.questId);
                }}
              >
                {C.play}
              </button>
            )}
          </li>
        ))}
      </ol>
      {favours.length > 0 && (
        <section className="map-favours" aria-labelledby="map-favours-title">
          <h3 className="book__subhead" id="map-favours-title">
            {C.favours}
          </h3>
          <p className="book__help">{C.favoursHelp}</p>
          <ol className="map-stops">
            {favours.map((f) => (
              <li
                key={f.questId}
                className="map-stop"
                data-status={f.status}
                data-quest={f.questId}
              >
                <StopPicture picture={stopPicture(f.place)} />
                <span className="map-stop__title">
                  <span lang="es">{f.title.es}</span>
                  <span className="map-stop__en">{f.title.en}</span>
                </span>
                {f.status === 'locked' ? (
                  <span className="map-stop__status">
                    {f.after ? C.opensAfter(f.after.es) : C.favourLocked}
                  </span>
                ) : f.status === 'done' ? (
                  <DoneActions questId={f.questId} onPlay={onPlay} />
                ) : (
                  <button
                    type="button"
                    className="button button--small"
                    onClick={() => {
                      onPlay();
                      void startQuest(f.questId);
                    }}
                  >
                    {C.play}
                  </button>
                )}
              </li>
            ))}
          </ol>
        </section>
      )}
      {book.zones.some((z) => z.zone === zoneFile.zone + 1) && (
        <>
          <h3 className="book__subhead">{C.nextZone}</h3>
          {next.open ? (
            <p>{C.nextZoneOpen}</p>
          ) : (
            <>
              <p>{C.nextZoneShut}</p>
              <ul className="book__checks">
                <li data-ok={cond.boss}>
                  {C.condBoss(questTitle(zoneFile.unlock.bossQuest)?.es ?? '')}
                </li>
                <li data-ok={cond.knownShare.ok}>
                  {C.condWords(
                    Math.floor(cond.knownShare.value * 100),
                    percent(cond.knownShare.needed),
                  )}
                </li>
                <li data-ok={cond.listeningCheck === true}>{C.condListening}</li>
              </ul>
            </>
          )}
        </>
      )}
      {newZone === null && <ZoneTravel onTravelled={onPlay} />}
    </>
  );
}

/**
 * The actions of a finished quest: play it again as it is, or as a harder challenge.
 * The stars show the best challenge result.
 */
function DoneActions({ questId, onPlay }: { questId: string; onPlay: () => void }) {
  const startQuest = useGameStore((s) => s.startQuest);
  const startChallenge = useGameStore((s) => s.startChallenge);
  const info = useGameStore((s) => s.challengeInfo());
  const saved = useGameStore((s) => s.profile?.settings.challenges?.[questId]);
  const stars = saved?.stars ?? 0;
  return (
    <span className="map-stop__actions">
      <button
        type="button"
        className="button button--small button--quiet"
        onClick={() => {
          onPlay();
          void startQuest(questId);
        }}
      >
        {C.again}
      </button>
      {info && (
        <button
          type="button"
          className="button button--small challenge-button"
          data-testid={`challenge-${questId}`}
          data-stars={stars}
          title={info.help}
          aria-label={C.challenge(info.title.es, stars)}
          onClick={() => {
            onPlay();
            void startChallenge(questId);
          }}
        >
          <span lang="es">{info.title.es}</span>
          <span className="challenge-stars" aria-hidden="true">
            {[1, 2, 3].map((n) => (
              <Icon key={n} name="star" className={n <= stars ? 'star star--on' : 'star'} />
            ))}
          </span>
        </button>
      )}
    </span>
  );
}

/** The place of a quest, with the mark of its state. */
function StopPicture({ picture }: { picture: string | null }) {
  if (!picture) return <span className="map-stop__mark" aria-hidden="true" />;
  return (
    <span className="map-stop__picture" aria-hidden="true">
      <img src={assetUrl(picture)} alt="" width={96} height={72} loading="lazy" />
      <span className="map-stop__mark" />
    </span>
  );
}

/** La Galería del Tiempo: the culture lessons, free play. */
function GalleryPage({ onPlay }: { onPlay: () => void }) {
  const questProgress = useGameStore((s) => s.questProgress);
  const startQuest = useGameStore((s) => s.startQuest);
  const openZones = useGameStore((s) => s.openZones);
  const lessons = bookContent()
    .zones.filter((z) => openZones.includes(z.zone))
    .flatMap((zone) =>
      zone.quests.filter((q) => q.kind === 'culture').map((q) => ({ ...q, zone })),
    );
  return (
    <>
      <p className="book__help">{C.galleryHelp}</p>
      <ol className="map-stops">
        {lessons.map((lesson) => {
          const done = isQuestComplete(lesson.id, questProgress);
          const open = isQuestAvailable(lesson.id, lesson.zone, questProgress);
          const status = done ? 'done' : open ? 'open' : 'locked';
          const after = lockedBy(lesson.requires, questProgress);
          return (
            <li key={lesson.id} className="map-stop" data-status={status} data-quest={lesson.id}>
              <StopPicture picture={lessonPicture(lesson.id)} />
              <span className="map-stop__title">
                <span lang="es">{lesson.title.es}</span>
                {lesson.title.en !== lesson.title.es && (
                  <span className="map-stop__en">{lesson.title.en}</span>
                )}
              </span>
              {done ? (
                <DoneActions questId={lesson.id} onPlay={onPlay} />
              ) : open ? (
                <button
                  type="button"
                  className="button button--small"
                  onClick={() => {
                    onPlay();
                    void startQuest(lesson.id);
                  }}
                >
                  {done ? C.again : C.play}
                </button>
              ) : (
                <span className="map-stop__status">
                  {after ? C.opensAfter(after.es) : C.stopStatus.locked}
                </span>
              )}
            </li>
          );
        })}
      </ol>
    </>
  );
}

function MuseumPage() {
  const collectibles = useGameStore((s) => s.collectibles);
  const content = bookContent();
  const has = (kind: string, id: string) =>
    collectibles.some((c) => c.kind === kind && c.itemId === id);
  const postcards = content.postcards.filter((p) => has('postcard', p.id));
  const cards = content.toolCards.filter((t) => t.status === 'ready' && has('tool_card', t.id));

  return (
    <>
      <h3 className="book__subhead">{C.postcards}</h3>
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
      <h3 className="book__subhead">{C.toolCards}</h3>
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
    </>
  );
}

function JournalPage() {
  const questProgress = useGameStore((s) => s.questProgress);
  const content = bookContent();
  const done = (id: string) =>
    questProgress.some((q) => q.questId === id && q.status === 'completed');
  if (!done(JOURNAL_AFTER)) return <p className="book__help">{C.journalLocked}</p>;
  const pages = content.zones.flatMap((z) => z.journal ?? []).filter((page) => done(page.after));
  return (
    <>
      <p className="book__help">{C.journalHelp}</p>
      {pages.map((page) => (
        <JournalEntryForm key={page.id} page={page} words={content.words} />
      ))}
      <LettersSection done={done} />
    </>
  );
}

function JournalEntryForm({
  page,
  words,
}: {
  page: JournalPrompt;
  words: ReturnType<typeof bookContent>['words'];
}) {
  const saved = useGameStore((s) => s.profile?.settings.journal?.[page.id]?.text ?? '');
  const saveJournal = useGameStore((s) => s.saveJournal);
  const [text, setText] = useState(saved || `${page.starter} `);
  const [showExample, setShowExample] = useState(false);
  const [status, setStatus] = useState<'idle' | 'saved'>('idle');
  const id = `journal-${page.id}`;

  return (
    <form
      className="journal-page"
      data-page={page.id}
      onSubmit={(event) => {
        event.preventDefault();
        void saveJournal(page.id, text).then(() => setStatus('saved'));
      }}
    >
      <label htmlFor={id} className="journal-page__task">
        {page.en}
      </label>
      <textarea
        id={id}
        className="journal-page__text"
        lang="es"
        rows={4}
        value={text}
        onChange={(event) => {
          setText(event.target.value);
          setStatus('idle');
        }}
      />
      <p className="book__small">
        {C.helpWords}:{' '}
        {page.words
          .map((wordId) => words.get(wordId))
          .filter((w) => w !== undefined)
          .map((w, i) => (
            <span key={w.id}>
              {i > 0 && ', '}
              <span lang="es">{w.es}</span> ({w.en})
            </span>
          ))}
      </p>
      {showExample ? (
        <p className="book__small">
          {C.example} <span lang="es">{page.example}</span>
        </p>
      ) : (
        <button type="button" className="link-button" onClick={() => setShowExample(true)}>
          {C.showExample}
        </button>
      )}
      <div className="journal-page__actions">
        <button type="submit" className="button button--small">
          {C.save}
        </button>
        <span role="status" className="book__small">
          {status === 'saved' ? C.saved : ''}
        </span>
      </div>
      <JournalFeedback pageId={page.id} task={page.en} text={text} />
    </form>
  );
}

const STATE_ORDER: (keyof WordCounts)[] = [
  'mastered',
  'known',
  'learning',
  'fading',
  'new',
  'unseen',
];

function StatsPage() {
  const progress = useGameStore((s) => s.progress);
  const loadSessions = useGameStore((s) => s.loadSessions);
  const openZones = useGameStore((s) => s.openZones);
  const wordIds = [...bookContent().words.values()]
    .filter((w) => openZones.includes(w.zone))
    .map((w) => w.id);
  const [sessions, setSessions] = useState<SessionRecord[] | null>(null);
  useEffect(() => {
    void loadSessions().then(setSessions);
  }, [loadSessions]);
  const counts = wordsByState(wordIds, progress, new Date());
  const accuracy = sessions ? overallAccuracy(sessions) : null;

  return (
    <>
      <h3 className="book__subhead">{C.words}</h3>
      <div className="stats-bar" aria-hidden="true">
        {STATE_ORDER.filter((state) => counts[state] > 0).map((state) => (
          <span key={state} data-state={state} style={{ flexGrow: counts[state] }} />
        ))}
      </div>
      <dl className="stats">
        {STATE_ORDER.map((state) => (
          <div key={state} className="stats__row" data-state={state}>
            <dt>{C.states[state]}</dt>
            <dd>{counts[state]}</dd>
          </div>
        ))}
      </dl>
      {sessions && (
        <>
          <p className="book__strong" data-testid="days-played">
            {C.days(daysPlayed(sessions, new Date().getTimezoneOffset()))}
          </p>
          <p>{C.accuracy(accuracy === null ? null : percent(accuracy))}</p>
        </>
      )}
      <p className="book__help">{C.noStreak}</p>
    </>
  );
}
