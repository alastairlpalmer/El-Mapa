import { useEffect, useRef, useState } from 'react';
import type { LanternFile, LanternPlace, LanternSecret } from '@/content';
import { useGameStore } from '@/store/gameStore';
import { assetUrl } from '@/ui/asset';
import { stopSpanish } from '@/ui/audio';
import { bookContent } from '@/ui/contentLookup';
import { Icon } from '@/ui/icons';
import { playSound } from '@/ui/sfx';
import { LANTERN_COPY as C } from '@/lantern/lanternCopy';
import {
  lanternFile,
  lightsToNext,
  NO_LIGHTS,
  openPlaces,
  openSecrets,
  placePicture,
  placesByZone,
  zoneName,
  zoneOf,
} from '@/lantern/lanternData';
import { ModeProgress } from '@/modes/ModeProgress';
import { TrueStory } from '@/modes/TrueStory';
import { XpGained } from '@/progress/XpGained';
import { useModeStore } from '@/modes/modeStore';
import { startNight } from '@/lantern/nightSound';
import { NightWalk } from '@/lantern/NightWalk';
import { createRound, type Round } from '@/lantern/round';
import '@/lantern/lantern.css';
import '@/modes/modes.css';
import { useModal } from '@/ui/useModal';

type Screen =
  | { kind: 'lobby' }
  | { kind: 'walk'; place: LanternPlace; round: Round; seed: number }
  | { kind: 'end'; place: LanternPlace; round: Round; opened: boolean };

function newRound(file: LanternFile, place: LanternPlace): { seed: number; round: Round | null } {
  const seed = Math.floor(Math.random() * 2 ** 31);
  const round = createRound({
    progress: Object.values(useGameStore.getState().progress),
    words: bookContent().words,
    leaveOut: file.leaveOut,
    neverTogether: file.neverTogether,
    painted: place.painted ?? [],
    zone: zoneOf(place),
    now: new Date(),
    seed,
  });
  return { seed, round };
}

/** Rosa's lantern: choose a place, walk in the dark, and read the notebook. */
export function LanternGame() {
  const save = useGameStore((s) => s.profile?.settings.lantern ?? NO_LIGHTS);
  const questProgress = useGameStore((s) => s.questProgress);
  const saveSettings = useGameStore((s) => s.saveSettings);
  const goTo = useModeStore((s) => s.goTo);
  const leave = useModeStore((s) => s.leave);
  const [screen, setScreen] = useState<Screen>({ kind: 'lobby' });
  const [notebook, setNotebook] = useState(false);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const file = lanternFile();

  useEffect(() => startNight(), []);
  useEffect(() => titleRef.current?.focus(), [screen.kind]);
  if (!file) return null;

  const places = openPlaces(file, questProgress);
  const pages = openSecrets(file, save.lights);
  const toNext = lightsToNext(file, save.lights);

  function start(place: LanternPlace) {
    if (!file) return;
    const { seed, round } = newRound(file, place);
    if (!round) return;
    goTo(place.scene);
    setScreen({ kind: 'walk', place, round, seed });
  }

  function finish(place: LanternPlace, round: Round) {
    if (!file) return;
    const now = useGameStore.getState().profile?.settings.lantern ?? NO_LIGHTS;
    const lights = now.lights + round.lights;
    const opened = openSecrets(file, lights).length > openSecrets(file, now.lights).length;
    void saveSettings({ lantern: { ...now, lights, walks: now.walks + 1 } });
    playSound('complete');
    setScreen({ kind: 'end', place, round, opened });
  }

  function openNotebook() {
    setNotebook(true);
    playSound('paper');
    if (save.pagesRead !== pages.length)
      void saveSettings({ lantern: { ...save, pagesRead: pages.length } });
  }

  const purse = (
    <p className="lantern-lights" data-testid="lantern-lights">
      <Icon name="lantern" /> {C.lights(save.lights)}
      <span>{toNext === null ? C.allPages : C.nextPage(toNext)}</span>
      <ModeProgress value={save.lights} steps={file.secrets.map((s) => s.lights)} />
    </p>
  );

  return (
    <>
      {screen.kind === 'walk' && (
        <NightWalk
          key={screen.seed}
          first={screen.round}
          clues={file.clues}
          seed={screen.seed}
          sceneId={screen.place.scene}
          onEnd={(round) => finish(screen.place, round)}
          onLeave={() => {
            goTo(null);
            setScreen({ kind: 'lobby' });
          }}
        />
      )}
      {screen.kind === 'lobby' && (
        <div className="screen screen--centre lantern-night">
          <section className="panel mode-card" aria-labelledby="lantern-title">
            <h1 id="lantern-title" ref={titleRef} tabIndex={-1} lang="es">
              {file.title.es}
            </h1>
            <p>{C.intro}</p>
            {purse}
            <h2>{C.choose}</h2>
            {placesByZone(places).map((group) => (
              <section key={group.zone} aria-labelledby={`lantern-zone-${group.zone}`}>
                <h3 id={`lantern-zone-${group.zone}`} className="mode-zone" lang="es">
                  {zoneName(group.zone)}
                </h3>
                <ul className="mode-places">
                  {group.places.map((place) => (
                    <PlaceButton key={place.scene} place={place} onStart={() => start(place)} />
                  ))}
                </ul>
              </section>
            ))}
            {places.length < file.places.length && (
              <p className="muted">{C.more(file.places.length - places.length)}</p>
            )}
            <div className="mode-actions">
              <button
                type="button"
                className="button button--quiet"
                data-testid="open-notebook"
                onClick={openNotebook}
              >
                <Icon name="journal" /> {C.notebook}
                {pages.length > save.pagesRead && (
                  <span className="mode-button__new">{C.newPage}</span>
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
            aria-labelledby="lantern-end"
            data-testid="lantern-end"
          >
            <h1 id="lantern-end" ref={titleRef} tabIndex={-1}>
              {C.done}
            </h1>
            <p className="mode-won">{C.won(screen.round.lights)}</p>
            <XpGained />
            {purse}
            {screen.round.again.length > 0 && (
              <p>
                {C.practise}{' '}
                {screen.round.again.map((id, i) => (
                  <span key={id}>
                    {i > 0 && ', '}
                    <strong lang="es">{bookContent().words.get(id)?.es}</strong>
                  </span>
                ))}
              </p>
            )}
            {screen.opened && <p className="mode-opened">{C.opened}</p>}
            <div className="mode-actions">
              {screen.opened && (
                <button type="button" className="button" onClick={openNotebook}>
                  {C.read}
                </button>
              )}
              <button
                type="button"
                className={screen.opened ? 'button button--quiet' : 'button'}
                onClick={() => {
                  goTo(null);
                  setScreen({ kind: 'lobby' });
                }}
              >
                {C.again}
              </button>
              <button type="button" className="button button--quiet" onClick={leave}>
                {C.home}
              </button>
            </div>
          </section>
        </div>
      )}
      {notebook && (
        <Notebook secrets={file.secrets} lights={save.lights} onClose={() => setNotebook(false)} />
      )}
    </>
  );
}

function PlaceButton({ place, onStart }: { place: LanternPlace; onStart: () => void }) {
  const picture = placePicture(place);
  return (
    <li>
      <button type="button" className="mode-place" data-place={place.scene} onClick={onStart}>
        {picture && <img src={assetUrl(picture)} alt="" loading="lazy" />}
        <span className="mode-place__name">
          <span lang="es">{place.name.es}</span>
          {place.name.en !== place.name.es && <small>{place.name.en}</small>}
        </span>
      </button>
    </li>
  );
}

function Notebook({
  secrets,
  lights,
  onClose,
}: {
  secrets: readonly LanternSecret[];
  lights: number;
  onClose: () => void;
}) {
  const open = secrets.filter((s) => s.lights <= lights);
  // The newest page is open first.
  const [current, setCurrent] = useState<string | null>(open.at(-1)?.id ?? null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const modalRef = useRef<HTMLDivElement>(null);
  useModal(modalRef);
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
    <div ref={modalRef} className="modal-backdrop modal-backdrop--centre" onClick={onClose}>
      <section
        className="book"
        role="dialog"
        aria-modal="true"
        aria-labelledby="notebook-title"
        onClick={(event) => event.stopPropagation()}
      >
        <header className="settings__head">
          <h2 id="notebook-title">{C.notebook}</h2>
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
          {open.length === 0 && <p className="book__help">{C.noPages}</p>}
          <ol className="notebook">
            {secrets.map((secret) =>
              secret.lights > lights ? (
                <li key={secret.id} className="notebook__page" data-locked="true">
                  <Icon name="lock" /> {C.lockedPage(secret.lights)}
                </li>
              ) : (
                <li key={secret.id} className="notebook__page" data-secret={secret.id}>
                  <button
                    type="button"
                    className="notebook__title"
                    aria-expanded={current === secret.id}
                    onClick={() => setCurrent(current === secret.id ? null : secret.id)}
                  >
                    <span lang="es">{secret.title.es}</span> <small>{secret.title.en}</small>
                  </button>
                  {current === secret.id && <TrueStory story={secret} />}
                </li>
              ),
            )}
          </ol>
        </div>
      </section>
    </div>
  );
}
