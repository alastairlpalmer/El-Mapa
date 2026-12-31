/**
 * The opening film: a globe turns, Rosa's route goes through the years, Spanish words bring back
 * the colour of the world, and the title opens. About 13 seconds, on every load of the page.
 * "Skip", Escape or Enter goes to the game. A touch turns the sound on, if the browser waits for
 * one; if not, it also goes to the game. With reduced motion, or with no WebGL,
 * it is one still picture with a button.
 */
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import opening from '@content/story/opening.json';
import {
  BEATS,
  cameraAt,
  captionAt,
  LEAVE_MS,
  splashesAt,
  STOPS,
  stopSprites,
  turnBlur,
  wordSprites,
  type Sprite,
} from '@/opening/film';
import { createGlobe, type Globe, type Rgb } from '@/opening/globe';
import { OPENING_COPY as C } from '@/opening/openingCopy';
import { useOpening, wantsStill } from '@/opening/openingStore';
import { drawOverlay } from '@/opening/overlay';
import { FilmSound, renderFilmSound } from '@/opening/sound';
import { askForAudio } from '@/sound/context';
import { assetUrl } from '@/ui/asset';
import { regionPicture } from '@/ui/bookArt';
import { COPY } from '@/ui/copy';
import { Icon } from '@/ui/icons';
import { useSoundStore } from '@/ui/sfx';
import { useModal } from '@/ui/useModal';
import './opening.css';

/** A slow connection: after this time, the game is more important than the film. */
const WAIT_MS = 4000;
/** After a stop (another tab, a slow phone), the film goes on from the same place. */
const LONGEST_STEP_MS = 200;
const MAX_SHARPNESS = 2;
/** The share of the free space that the globe takes. */
const GLOBE_WIDTH = 0.42;
const GLOBE_HEIGHT = 0.4;
/** Slower than this (about 28 pictures a second): draw fewer pixels. */
const SLOW_FRAME_MS = 36;
const TEST_FRAMES = 12;
/** The browser needs a moment to say that sound is allowed. */
const ASK_MS = 300;
/** A second touch, right after the one for the sound, does not end the film. */
const DOUBLE_TOUCH_MS = 600;

const TITLE_STYLE = {
  '--title-scroll': `url("${assetUrl('art/book/title.webp')}")`,
} as CSSProperties;

function loadPicture(path: string): Promise<HTMLImageElement> {
  const image = new Image();
  image.src = assetUrl(path);
  return image.decode().then(() => image);
}

function place(element: HTMLElement | null, sprite: Sprite, radius: number): void {
  if (!element) return;
  element.style.opacity = String(sprite.opacity);
  element.style.transform = `translate(-50%, -50%) translate(${sprite.x * radius}px, ${-sprite.y * radius}px) scale(${sprite.scale})`;
}

export function Opening() {
  const setStage = useOpening((s) => s.setStage);
  const stage = useOpening((s) => s.stage);
  const [ready, setReady] = useState(false);
  const [still, setStill] = useState(wantsStill);
  const [line, setLine] = useState(0);
  /** The browser waits for a touch before it plays sound. */
  const [silent, setSilent] = useState(false);
  const sound = useRef<FilmSound | null>(null);
  const soundAt = useRef(-Infinity);
  const root = useRef<HTMLDivElement>(null);
  const space = useRef<HTMLDivElement>(null);
  const globeCanvas = useRef<HTMLCanvasElement>(null);
  const overCanvas = useRef<HTMLCanvasElement>(null);
  const pictures = useRef<(HTMLElement | null)[]>([]);
  const words = useRef<(HTMLElement | null)[]>([]);
  /** Set by the film. Before the film is ready, there is nothing to leave. */
  const leave = useRef(() => setStage('done'));
  useModal(root);

  useEffect(() => {
    root.current?.focus({ preventScroll: true });
    const onKey = (event: KeyboardEvent) => {
      if (!['Escape', 'Enter', ' '].includes(event.key)) return;
      // Enter on a button presses that button.
      if (event.key !== 'Escape' && event.target instanceof HTMLButtonElement) return;
      event.preventDefault();
      leave.current();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // The sound is made while the film starts. It plays when the browser lets it.
  useEffect(() => {
    if (wantsStill() || !useSoundStore.getState().on) return;
    const audio = askForAudio();
    if (!audio) return;
    let over = false;
    renderFilmSound().then(
      (buffer) => {
        if (!over) sound.current = new FilmSound(audio, buffer);
      },
      (error: unknown) => console.error(error), // The film also works with no sound.
    );
    const check = () => setSilent(audio.state !== 'running');
    const asked = setTimeout(check, ASK_MS);
    const onShow = () => {
      if (!document.hidden) askForAudio();
    };
    audio.addEventListener('statechange', check);
    document.addEventListener('visibilitychange', onShow);
    return () => {
      over = true;
      clearTimeout(asked);
      audio.removeEventListener('statechange', check);
      document.removeEventListener('visibilitychange', onShow);
      sound.current?.close(true);
      sound.current = null;
    };
  }, []);
  const turnSoundOn = () => {
    soundAt.current = performance.now();
    setSilent(false);
    askForAudio();
  };

  useEffect(() => {
    let over = false;
    let frame = 0;
    let globe: Globe | null = null;
    let onResize: (() => void) | undefined;
    const end = () => {
      if (!over) setStage('done');
    };
    const tooLate = setTimeout(end, WAIT_MS);

    const start = (picture: HTMLImageElement) => {
      const [canvas, over2d, box] = [globeCanvas.current!, overCanvas.current!, space.current!];
      const style = getComputedStyle(root.current!);
      const token = (name: string) => style.getPropertyValue(`--color-${name}`).trim();
      const rgb = (name: string): Rgb => {
        const hex = token(name);
        return [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255) as unknown as Rgb;
      };
      globe = createGlobe(canvas, picture, {
        night: rgb('villaluz-sky-night-top'),
        sepiaDark: rgb('sepia-600'),
        sepiaLight: rgb('sepia-200'),
        glow: rgb('gold-glow'),
        air: rgb('villaluz-sky-morning-top'),
        shadow: rgb('villaluz-shadow'),
      });
      const pen = over2d.getContext('2d');
      const isStill = wantsStill() || !globe;
      if (isStill) setStill(true);
      const colours = {
        gold: token('gold'),
        glow: token('gold-glow'),
        pin: token('villaluz-geranium'),
        pinEdge: token('on-night'),
      };

      let sharpness = Math.min(window.devicePixelRatio || 1, MAX_SHARPNESS);
      let size = { x: 0, y: 0, radius: 0 };
      const measure = () => {
        const { clientWidth: width, clientHeight: height } = root.current!;
        for (const c of [canvas, over2d]) {
          c.width = Math.round(width * sharpness);
          c.height = Math.round(height * sharpness);
        }
        size = {
          x: width / 2,
          y: box.offsetTop + box.clientHeight / 2,
          radius: Math.min(box.clientWidth * GLOBE_WIDTH, box.clientHeight * GLOBE_HEIGHT),
        };
        root.current!.style.setProperty('--globe-x', `${size.x}px`);
        root.current!.style.setProperty('--globe-y', `${size.y}px`);
        root.current!.style.setProperty('--globe-r', `${size.radius}px`);
      };

      let time = isStill ? BEATS.end : 0;
      let left = -1; // How long the film is leaving. -1 = it plays.
      const draw = () => {
        const camera = cameraAt(time);
        if (left > 0) camera.scale *= 1 + 5 * (left / LEAVE_MS) ** 2;
        const pixels = {
          x: size.x * sharpness,
          y: size.y * sharpness,
          radius: size.radius * sharpness,
        };
        globe?.draw({ camera, blur: turnBlur(time), splashes: splashesAt(time), ...pixels });
        if (isStill) return;
        if (pen) drawOverlay(pen, { time, camera, ...pixels }, colours);
        stopSprites(time).forEach((s, i) => place(pictures.current[i]!, s, size.radius));
        wordSprites(time).forEach((s, i) => place(words.current[i]!, s, size.radius));
      };

      measure();
      draw();
      onResize = () => {
        measure();
        draw();
      };
      window.addEventListener('resize', onResize);
      setReady(true);

      let last = performance.now();
      let frames = 0;
      let spent = 0;
      const step = (now: number) => {
        const passed = Math.min(LONGEST_STEP_MS, Math.max(0, now - last));
        last = now;
        frames += 1;
        spent += passed;
        if (frames === TEST_FRAMES && spent / TEST_FRAMES > SLOW_FRAME_MS && sharpness > 0.75) {
          sharpness = Math.max(0.75, sharpness / 2);
          measure();
        }
        if (left < 0) {
          time += passed;
          sound.current?.follow(time);
          setLine(captionAt(time));
          if (time >= BEATS.title && useOpening.getState().stage === 'film') setStage('title');
          if (time >= BEATS.end) leave.current();
        } else {
          left += passed;
          if (left >= LEAVE_MS) return end();
        }
        draw();
        frame = requestAnimationFrame(step);
      };
      leave.current = () => {
        if (left >= 0) return;
        left = 0;
        sound.current?.close(time < BEATS.end);
        setStage('leaving');
        if (!isStill) return;
        // The still picture only fades.
        setTimeout(end, LEAVE_MS);
      };
      if (isStill) setStage('title');
      else frame = requestAnimationFrame(step);
    };

    loadPicture('art/opening/world.webp').then(
      (picture) => {
        if (over || useOpening.getState().stage === 'done') return;
        clearTimeout(tooLate);
        start(picture);
      },
      end, // No picture, no film.
    );
    return () => {
      over = true;
      clearTimeout(tooLate);
      cancelAnimationFrame(frame);
      if (onResize) window.removeEventListener('resize', onResize);
      globe?.destroy();
    };
  }, [setStage]);

  return (
    <div
      ref={root}
      className="opening"
      role="dialog"
      aria-modal="true"
      aria-label={C.label}
      tabIndex={-1}
      data-testid="opening"
      data-stage={stage}
      data-ready={ready}
      data-still={still}
      style={{ '--leave': `${LEAVE_MS}ms` } as CSSProperties}
      onClick={() => {
        if (silent && !still) turnSoundOn();
        else if (performance.now() - soundAt.current > DOUBLE_TOUCH_MS) leave.current();
      }}
    >
      <canvas ref={globeCanvas} className="opening__canvas" aria-hidden="true" />
      <canvas ref={overCanvas} className="opening__canvas" aria-hidden="true" />
      <div className="opening__sprites" aria-hidden="true">
        {STOPS.map((stop, i) => (
          <figure
            key={stop.zone}
            ref={(element) => {
              pictures.current[i] = element;
            }}
            className="opening__stop"
          >
            <img src={assetUrl(regionPicture(stop.zone))} alt="" />
            <figcaption>{stop.year}</figcaption>
          </figure>
        ))}
        {opening.words.map((word, i) => (
          <span
            key={word}
            ref={(element) => {
              words.current[i] = element;
            }}
            className="opening__word"
            lang="es"
          >
            {word}
          </span>
        ))}
      </div>
      <div ref={space} className="opening__space">
        {(stage === 'title' || stage === 'leaving') && ready && (
          <p className="opening__title" style={TITLE_STYLE} lang="es">
            <span>{COPY.gameTitle}</span>
          </p>
        )}
      </div>
      <div className="opening__foot">
        {ready && (
          <p key={still ? 'still' : line} className="opening__line" role="status">
            {still ? C.still : C.lines[line]}
          </p>
        )}
        {silent && !still && (
          <button
            type="button"
            className="button button--small button--quiet opening__sound"
            onClick={(event) => {
              event.stopPropagation();
              turnSoundOn();
            }}
          >
            <Icon name="play" />
            {C.sound}
          </button>
        )}
        <button
          type="button"
          onClick={(event) => {
            event.stopPropagation();
            leave.current();
          }}
          className={`button button--small${still ? '' : ' button--quiet'} opening__skip`}
        >
          {still ? C.go : C.skip}
        </button>
      </div>
      {/* The same first look as index.html, until the globe is ready. */}
      <div className="splash opening__splash" aria-hidden="true">
        <img src={assetUrl('icons/icon.svg')} alt="" width={112} height={112} />
        {COPY.gameTitle}
      </div>
    </div>
  );
}
