import { useEffect, useRef, useState } from 'react';
import type { MessagesFile } from '@/content';
import { zoneName } from '@/lantern/lanternData';
import { Errand } from '@/messages/Errand';
import { MESSAGES_COPY as C } from '@/messages/messagesCopy';
import {
  isComplete,
  messagesFile,
  MIX,
  mixedRegion,
  openRegions,
  openStories,
  stampsToNext,
  zoneTotal,
  type Region,
} from '@/messages/messagesData';
import { createRun, NO_STAMPS, saveAfter, stampsOf, type Run } from '@/messages/run';
import { useModeStore } from '@/modes/modeStore';
import { ModeProgress } from '@/modes/ModeProgress';
import { TrueStory } from '@/modes/TrueStory';
import { useGameStore } from '@/store/gameStore';
import { assetUrl } from '@/ui/asset';
import { stopSpanish } from '@/ui/audio';
import { MAP_PICTURE, MAP_PINS, regionPicture } from '@/ui/bookArt';
import { Icon } from '@/ui/icons';
import { playSound } from '@/ui/sfx';
import '@/messages/messages.css';
import '@/modes/modes.css';

type Screen =
  | { kind: 'lobby' }
  | { kind: 'run'; run: Run; seed: number }
  | { kind: 'end'; run: Run; opened: boolean; complete: number | null };

const savedMessages = () => useGameStore.getState().profile?.settings.messages ?? NO_STAMPS;

function newRun(region: Region): { seed: number; run: Run | null } {
  const seed = Math.floor(Math.random() * 2 ** 31);
  return { seed, run: createRun({ messages: region.messages, save: savedMessages(), seed }) };
}

/** Los recados: choose a region, carry the messages, and read the album. */
export function MessagesGame() {
  const save = useGameStore((s) => s.profile?.settings.messages ?? NO_STAMPS);
  const questProgress = useGameStore((s) => s.questProgress);
  const saveSettings = useGameStore((s) => s.saveSettings);
  const goTo = useModeStore((s) => s.goTo);
  const leave = useModeStore((s) => s.leave);
  const [screen, setScreen] = useState<Screen>({ kind: 'lobby' });
  const [album, setAlbum] = useState(false);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const file = messagesFile();

  useEffect(() => titleRef.current?.focus(), [screen.kind]);
  if (!file) return null;

  const regions = openRegions(file, questProgress);
  const mix = mixedRegion(regions, save.clean);
  const stories = openStories(file, save.stamps);
  const toNext = stampsToNext(file, save.stamps);

  function start(region: Region) {
    const { seed, run } = newRun(region);
    if (run) setScreen({ kind: 'run', run, seed });
  }

  function finish(run: Run) {
    if (!file) return;
    const before = savedMessages();
    const after = saveAfter(before, run);
    void saveSettings({ messages: after });
    playSound('complete');
    const opened = openStories(file, after.stamps).length > openStories(file, before.stamps).length;
    // The last message of a zone is known now.
    const complete = regions.find(
      (r) =>
        r.messages.length === zoneTotal(file, r.zone) &&
        isComplete(r, after.clean) &&
        !isComplete(r, before.clean),
    );
    setScreen({ kind: 'end', run, opened, complete: complete?.zone ?? null });
  }

  function toLobby() {
    goTo(null);
    setScreen({ kind: 'lobby' });
  }

  function openAlbum() {
    setAlbum(true);
    playSound('paper');
    if (save.storiesRead !== stories.length)
      void saveSettings({ messages: { ...save, storiesRead: stories.length } });
  }

  const purse = (
    <p className="messages-purse" data-testid="messages-stamps">
      <Icon name="message" /> {C.stamps(save.stamps)}
      <span>{toNext === null ? C.all : C.next(toNext)}</span>
      <ModeProgress value={save.stamps} steps={file.stamps.map((s) => s.stamps)} />
    </p>
  );

  return (
    <>
      {screen.kind === 'run' && (
        <Errand key={screen.seed} first={screen.run} file={file} onEnd={finish} onLeave={toLobby} />
      )}
      {screen.kind === 'lobby' && (
        <div className="screen screen--centre">
          <section className="panel mode-card" aria-labelledby="messages-title">
            <h1 id="messages-title" ref={titleRef} tabIndex={-1} lang="es">
              {file.title.es}
            </h1>
            <p>{C.intro}</p>
            {purse}
            <h2>{C.choose}</h2>
            <ul className="mode-places">
              {mix && <RegionButton region={mix} name={file.mix.es} onStart={() => start(mix)} />}
              {regions.map((region) => (
                <RegionButton
                  key={region.zone}
                  region={region}
                  name={zoneName(region.zone)}
                  known={region.messages.filter((m) => save.clean.includes(m.id)).length}
                  onStart={() => start(region)}
                />
              ))}
            </ul>
            {regions.length < 6 && <p className="muted">{C.more}</p>}
            <div className="mode-actions">
              <button
                type="button"
                className="button button--quiet"
                data-testid="open-album"
                onClick={openAlbum}
              >
                <Icon name="journal" /> {C.album}
                {stories.length > save.storiesRead && (
                  <span className="mode-button__new">{C.newStory}</span>
                )}
              </button>
              <button type="button" className="button button--quiet" onClick={leave}>
                {C.home}
              </button>
            </div>
          </section>
        </div>
      )}
      {screen.kind === 'end' && (
        <div className="screen mode-end">
          <section
            className="panel mode-card"
            aria-labelledby="messages-end"
            data-testid="messages-end"
          >
            <h1 id="messages-end" ref={titleRef} tabIndex={-1}>
              {C.done}
            </h1>
            <p className="mode-won">{C.plus(stampsOf(screen.run))}</p>
            {purse}
            <ul className="messages-said">
              {screen.run.results.map(({ id, result }) => (
                <li key={id} data-result={result}>
                  <Icon name={result === 'shown' ? 'again' : 'check'} />
                  <span lang="es">{screen.run.bag.find((m) => m.id === id)?.es}</span>
                </li>
              ))}
            </ul>
            {screen.complete !== null && (
              <p className="mode-opened">
                <Icon name="star" /> {C.complete(zoneName(screen.complete))}
              </p>
            )}
            {screen.opened && <p className="mode-opened">{C.opened}</p>}
            <div className="mode-actions">
              {screen.opened && (
                <button type="button" className="button" onClick={openAlbum}>
                  {C.read}
                </button>
              )}
              <button
                type="button"
                className={screen.opened ? 'button button--quiet' : 'button'}
                onClick={toLobby}
              >
                {C.back}
              </button>
              <button type="button" className="button button--quiet" onClick={leave}>
                {C.home}
              </button>
            </div>
          </section>
        </div>
      )}
      {album && <Album file={file} stamps={save.stamps} onClose={() => setAlbum(false)} />}
    </>
  );
}

function RegionButton({
  region,
  name,
  known,
  onStart,
}: {
  region: Region;
  name: string;
  /** Not given for the mixed round: the player knows all of it. */
  known?: number;
  onStart: () => void;
}) {
  // A zone with no place on the painted map has no picture yet.
  const picture =
    region.zone === MIX ? MAP_PICTURE : MAP_PINS[region.zone] ? regionPicture(region.zone) : null;
  const total = region.messages.length;
  const complete = known === total;
  return (
    <li>
      <button type="button" className="mode-place" data-zone={region.zone} onClick={onStart}>
        {picture && <img src={assetUrl(picture)} alt="" loading="lazy" />}
        <span className="mode-place__name">
          <span lang="es">{name}</span>
          <small>
            {known === undefined ? C.mix : complete ? C.allKnown(total) : C.known(known, total)}
          </small>
        </span>
        {complete && <Icon name="star" className="messages-star" />}
      </button>
    </li>
  );
}

function Album({
  file,
  stamps,
  onClose,
}: {
  file: MessagesFile;
  stamps: number;
  onClose: () => void;
}) {
  const open = openStories(file, stamps);
  // The newest story is open first.
  const [current, setCurrent] = useState(open.at(-1) ?? null);
  const closeRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    closeRef.current?.focus();
    const onKey = (event: KeyboardEvent) => event.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      stopSpanish();
    };
  }, [onClose]);

  return (
    <div className="modal-backdrop modal-backdrop--centre" onClick={onClose}>
      <section
        className="book"
        role="dialog"
        aria-modal="true"
        aria-labelledby="album-title"
        onClick={(event) => event.stopPropagation()}
      >
        <header className="settings__head">
          <h2 id="album-title">{C.album}</h2>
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
        <div className="book__page">
          {current ? (
            <article className="album__story" data-story={current.id}>
              <h3>
                <span lang="es">{current.title.es}</span> <small>{current.title.en}</small>
              </h3>
              {current.picture && (
                <img className="album__picture" src={assetUrl(current.picture)} alt="" />
              )}
              <TrueStory story={current} />
            </article>
          ) : (
            <p className="book__help">{C.noStories}</p>
          )}
          <ol className="album">
            {file.stamps.map((stamp) => (
              <li key={stamp.id}>
                {stamp.stamps <= stamps ? (
                  <button
                    type="button"
                    className="stamp"
                    aria-pressed={current?.id === stamp.id}
                    onClick={() => setCurrent(stamp)}
                  >
                    {stamp.picture ? (
                      <img src={assetUrl(stamp.picture)} alt="" />
                    ) : (
                      <Icon name="message" />
                    )}
                    <span lang="es">{stamp.title.es}</span>
                  </button>
                ) : (
                  <p className="stamp" data-locked="true">
                    <Icon name="lock" />
                    <span>{C.locked(stamp.stamps)}</span>
                  </p>
                )}
              </li>
            ))}
          </ol>
        </div>
      </section>
    </div>
  );
}
