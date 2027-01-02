import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useReducer,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent,
} from 'react';
import type { LanternFile, Word } from '@/content/schema';
import { getSceneDef } from '@/scenes/defs';
import { useSceneStore } from '@/scenes/sceneStore';
import { checkAnswer } from '@/services/answerChecker';
import { useGameStore } from '@/store/gameStore';
import { assetUrl } from '@/ui/asset';
import { playSpanish, stopSpanish } from '@/ui/audio';
import { AccentBar, composeAccent } from '@/ui/components/AccentBar';
import { AudioButtons } from '@/ui/components/AudioButtons';
import { Dock } from '@/ui/components/Dock';
import { MicButton } from '@/ui/components/MicButton';
import { bookContent } from '@/ui/contentLookup';
import { Icon } from '@/ui/icons';
import { playSound } from '@/ui/sfx';
import { LANTERN_COPY as C } from '@/lantern/lanternCopy';
import {
  currentWord,
  isStrong,
  roundReducer,
  savedRating,
  scatter,
  type Box,
  type Round,
} from '@/lantern/round';

interface Props {
  first: Round;
  clues: LanternFile['clues'];
  seed: number;
  sceneId: string;
  onEnd: (round: Round) => void;
  onLeave: () => void;
}

/** One walk: the dark, the light that follows the finger, the lost things, and the panel. */
export function NightWalk({ first, clues, seed, sceneId, onEnd, onLeave }: Props) {
  const [round, dispatch] = useReducer(roundReducer, first);
  const [startedAt] = useState(() => new Date().toISOString());
  const words = bookContent().words;
  const areaRef = useRef<HTMLDivElement>(null);
  const [area, setArea] = useState({ width: 1, height: 1 });
  /** The things that the light showed when the finger went down. */
  const litAtPress = useRef<string | null>(null);
  const hasVoice = useGameStore((s) => s.hasVoice);
  const practiseWord = useGameStore((s) => s.practiseWord);
  const recordPractice = useGameStore((s) => s.recordPractice);

  const id = currentWord(round);
  const word = id ? words.get(id) : undefined;
  // Fixed at the start: a rating in this walk does not change a clue to a word.
  const [clueOf] = useState(() => {
    const progress = useGameStore.getState().progress;
    return new Map(clues.filter((c) => isStrong(progress[c.word])).map((c) => [c.word, c]));
  });
  const clue = id ? clueOf.get(id) : undefined;

  // The play area is the part of the screen above the panel.
  useLayoutEffect(() => {
    const node = areaRef.current;
    if (!node) return;
    const update = () => setArea({ width: node.clientWidth, height: node.clientHeight });
    update();
    const observer = new ResizeObserver(update);
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  const boxes = useBoxes(round, sceneId, seed, area);
  const spotOf = (wordId: string) => {
    const box = boxes.get(wordId);
    return box ? { x: box.x + box.width / 2, y: box.y + box.height / 2 } : null;
  };

  const moveLight = useCallback((x: number, y: number) => {
    areaRef.current?.style.setProperty('--light-x', `${x}px`);
    areaRef.current?.style.setProperty('--light-y', `${y}px`);
  }, []);
  const lightAt = (wordId: string) => {
    const spot = spotOf(wordId);
    if (spot) moveLight(spot.x, spot.y);
  };
  const follow = (event: PointerEvent) => {
    if (round.phase !== 'find') return;
    const box = areaRef.current!.getBoundingClientRect();
    moveLight(event.clientX - box.left, event.clientY - box.top);
  };

  // In the second part, the light shows the thing to name.
  const named = round.phase === 'name' && id ? spotOf(id) : null;
  const nameX = named?.x ?? null;
  const nameY = named?.y ?? null;
  useEffect(() => {
    if (nameX !== null && nameY !== null) moveLight(nameX, nameY);
  }, [nameX, nameY, moveLight]);

  // Say the word to find.
  const say = round.phase === 'find' ? (clue?.es ?? word?.es) : undefined;
  useEffect(() => {
    if (!say) return;
    // After the sound of the last find.
    const timer = window.setTimeout(() => void playSpanish({ speak: say }), 700);
    return () => window.clearTimeout(timer);
  }, [say]);
  useEffect(() => () => stopSpanish(), []);

  // Each name is saved when it has its result, so a walk that stops early still counts.
  const savedCount = useRef(0);
  useEffect(() => {
    for (const { wordId, rating } of round.results.slice(savedCount.current)) {
      const before = useGameStore.getState().progress[wordId];
      practiseWord(
        wordId,
        savedRating(rating, before, !clueOf.has(wordId)),
        'name_object',
        rating !== 'again',
      );
    }
    savedCount.current = round.results.length;
  }, [round.results, practiseWord, clueOf]);

  const ended = useRef(false);
  useEffect(() => {
    if (round.phase !== 'end' || ended.current) return;
    ended.current = true;
    const good = round.results.filter((r) => r.rating !== 'again').length;
    recordPractice({
      kind: 'review',
      startedAt,
      words: round.results.length,
      accuracy: good / Math.max(1, round.results.length),
    });
    onEnd(round);
  }, [round, startedAt, recordPractice, onEnd]);

  function touch(thing: Word, fromKeyboard: boolean) {
    // A finger in the dark moves the light. Only a thing that you can see can be taken.
    if (!fromKeyboard && litAtPress.current !== thing.id) return;
    if (round.found.includes(thing.id)) return;
    dispatch({ type: 'touch', wordId: thing.id });
    if (thing.id === id) playSound('restore');
    else {
      // The wrong thing says its own name.
      void playSpanish({ speak: thing.es });
    }
  }

  const wrong = round.wrong ? words.get(round.wrong) : undefined;
  const total = round.targets.length;
  const done = round.phase === 'find' ? round.found.length : round.lit.length;

  return (
    <div className="night" data-phase={round.phase} data-testid="night-walk">
      <div
        ref={areaRef}
        className="night__area"
        style={{ '--streak': Math.min(round.streak, 5) } as CSSProperties}
        onPointerMove={follow}
        onPointerDownCapture={(event) => {
          const node = (event.target as Element).closest<HTMLElement>('[data-thing]');
          litAtPress.current = null;
          if (node) {
            const style = areaRef.current!.style;
            const box = areaRef.current!.getBoundingClientRect();
            const rect = node.getBoundingClientRect();
            const x = rect.left + rect.width / 2 - box.left;
            const y = rect.top + rect.height / 2 - box.top;
            const lightX = parseFloat(style.getPropertyValue('--light-x'));
            const lightY = parseFloat(style.getPropertyValue('--light-y'));
            if (Math.hypot(x - lightX, y - lightY) < Math.max(rect.width, rect.height) * 0.8)
              litAtPress.current = node.dataset.thing ?? null;
          }
          follow(event);
        }}
      >
        {[...boxes.keys()].map((thingId) => {
          const thing = words.get(thingId);
          const box = boxes.get(thingId);
          if (!thing?.image || !box) return null;
          const burning = round.phase === 'find' ? round.found : round.lit;
          return (
            <button
              key={thingId}
              type="button"
              className="night__thing"
              data-thing={thingId}
              data-lit={burning.includes(thingId) || undefined}
              data-now={(round.phase === 'name' && thingId === id) || undefined}
              data-wrong={round.wrong === thingId || undefined}
              disabled={round.phase !== 'find'}
              aria-label={thing.en}
              style={{ left: box.x, top: box.y, width: box.width, height: box.height }}
              onFocus={(event) => {
                if (event.currentTarget.matches(':focus-visible')) lightAt(thingId);
              }}
              onClick={(event) => touch(thing, event.detail === 0)}
            >
              <img src={assetUrl(thing.image)} alt="" draggable={false} />
            </button>
          );
        })}
        <div className="night__dark" aria-hidden="true" />
        <div className="night__fireflies" aria-hidden="true">
          {[0, 1, 2, 3, 4].map((n) => (
            <i key={n} style={{ '--n': n } as CSSProperties} />
          ))}
        </div>
        <button
          type="button"
          className="icon-button night__leave"
          aria-label={C.leave}
          onClick={onLeave}
        >
          <Icon name="close" />
        </button>
        <p className="night__score" data-testid="walk-lights">
          <Icon name="lantern" /> {C.lights(round.lights)}
        </p>
      </div>

      <div className="night__ground">
        <Dock label={C.task} className="night__dock">
          {round.phase === 'find' && word && (
            <div className="night__task" data-word={word.id}>
              <p className="night__line">
                {clue ? (hasVoice ? C.clue : C.clueRead) : hasVoice ? C.find : C.findRead}
                <span className="muted">{C.left(done, total)}</span>
              </p>
              <div className="night__row">
                <AudioButtons sound={{ speak: clue?.es ?? word.es }} />
                {round.helped || !hasVoice ? (
                  <p>
                    {!clue && C.lookFor} <strong lang="es">{clue?.es ?? word.es}</strong>
                    {round.helped && ` (${clue?.en ?? word.en})`}
                  </p>
                ) : null}
                {!round.helped && (
                  <button
                    type="button"
                    className="button button--quiet button--small night__help"
                    onClick={() => dispatch({ type: 'help' })}
                  >
                    <Icon name="hint" /> {C.help}
                  </button>
                )}
              </div>
              <p role="status" className="night__message">
                {wrong && (
                  <>
                    {C.thisIs} <strong lang="es">{wrong.es}</strong>.
                  </>
                )}
              </p>
            </div>
          )}
          {round.phase === 'name' && word && (
            <NameIt
              key={`${word.id}:${round.queue.length}:${round.lit.length}`}
              word={word}
              shown={round.part === 'shown'}
              again={round.again.includes(word.id) && round.queue.slice(1).includes(word.id)}
              intro={round.lit.length === 0 && round.again.length === 0}
              progress={C.left(done, total)}
              dispatch={dispatch}
            />
          )}
        </Dock>
      </div>
    </div>
  );
}

/** The smallest and largest size of a lost thing, and its share of the short side. */
const SIZE = { min: 72, max: 124, share: 0.18 } as const;
/** The buttons and the score at the top. */
const TOP_BAR = 64;
/** A thing of the painting counts when this share of it is in the play area. */
const IN_VIEW = 0.75;

/**
 * Where each thing is. A thing that the painting has (the map on the wall) stays there.
 * The others lie anywhere in the dark.
 */
function useBoxes(
  round: Round,
  sceneId: string,
  seed: number,
  area: { width: number; height: number },
): ReadonlyMap<string, Box> {
  const rects = useSceneStore((s) => (s.sceneId === sceneId ? s.rects : null));
  // Small changes of the panel must not move the things.
  const height = Math.floor(area.height / 48) * 48;
  return useMemo(() => {
    const boxes = new Map<string, Box>();
    if (!rects || area.width < 2) return boxes;
    const words = bookContent().words;
    const objects = getSceneDef(sceneId)?.objects ?? [];
    const taken: Box[] = [{ x: 0, y: 0, width: area.width, height: TOP_BAR }];
    const loose: string[] = [];
    for (const id of round.things) {
      const object = objects.find((o) => o.texture.path === words.get(id)?.image);
      const rect = object ? rects[object.id] : undefined;
      if (rect && inView(rect, { width: area.width, height }) >= IN_VIEW) {
        boxes.set(id, rect);
        taken.push(rect);
      } else loose.push(id);
    }
    const size = Math.min(SIZE.max, Math.max(SIZE.min, Math.min(area.width, height) * SIZE.share));
    const found = scatter(loose.length, size, { width: area.width, height }, taken, seed);
    loose.forEach((id, i) => boxes.set(id, found[i]!));
    // Small things are on top of large ones: the letter on the table.
    return new Map([...boxes].sort(([, a], [, b]) => b.width * b.height - a.width * a.height));
  }, [rects, round.things, sceneId, seed, area.width, height]);
}

function inView(rect: Box, area: { width: number; height: number }): number {
  const width = Math.min(rect.x + rect.width, area.width) - Math.max(rect.x, 0);
  const height = Math.min(rect.y + rect.height, area.height) - Math.max(rect.y, 0);
  return (Math.max(0, width) * Math.max(0, height)) / (rect.width * rect.height);
}

function NameIt({
  word,
  shown,
  again,
  intro,
  progress,
  dispatch,
}: {
  word: Word;
  shown: boolean;
  again: boolean;
  intro: boolean;
  progress: string;
  dispatch: (action: Parameters<typeof roundReducer>[1]) => void;
}) {
  const [text, setText] = useState('');
  const [message, setMessage] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const nextRef = useRef<HTMLButtonElement>(null);
  const accepted = [word.es, ...(word.alternatives ?? [])];

  useEffect(() => {
    if (shown) {
      nextRef.current?.focus();
      void playSpanish({ speak: word.es });
    } else inputRef.current?.focus({ preventScroll: true });
  }, [shown, word.es]);

  function answer(inputs: string[], mode: 'typed' | 'speech') {
    const results = inputs.map((t) => checkAnswer(t, accepted, { mode, zone: word.zone }));
    const good = results.find((r) => r.verdict === 'correct' || r.verdict === 'correct_with_note');
    const verdict =
      good?.verdict ?? (results.some((r) => r.verdict === 'almost') ? 'almost' : 'wrong');
    if (good) {
      playSound('restore');
      void playSpanish({ speak: word.es });
    } else {
      playSound('not_yet');
      setMessage(verdict === 'almost' ? C.almost : C.notYet);
    }
    dispatch({ type: 'name', verdict });
  }

  if (shown) {
    return (
      <div className="night__task" data-word={word.id}>
        <p className="night__answer" role="status">
          {C.itIs} <strong lang="es">{word.es}</strong>
          <small>{word.en}</small>
        </p>
        <div className="night__row">
          <AudioButtons sound={{ speak: word.es }} />
          {again && <p className="muted">{C.comesBack}</p>}
        </div>
        <button
          ref={nextRef}
          type="button"
          className="button dock__primary"
          onClick={() => dispatch({ type: 'continue' })}
        >
          {C.goOn}
        </button>
      </div>
    );
  }

  return (
    <form
      className="night__task"
      data-word={word.id}
      onSubmit={(event) => {
        event.preventDefault();
        if (text.trim() !== '') answer([text], 'typed');
      }}
    >
      <p className="night__line">
        {intro ? C.wind : C.name}
        <span className="muted">{progress}</span>
      </p>
      <div className="text-answer__row">
        {word.image && <img className="night__thumb" src={assetUrl(word.image)} alt={word.en} />}
        <input
          ref={inputRef}
          className="text-answer__input"
          lang="es"
          aria-label={C.name}
          autoComplete="off"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          enterKeyHint="done"
          value={text}
          onChange={(event) => setText(composeAccent(event.target.value) ?? event.target.value)}
        />
        <button type="submit" className="button">
          <Icon name="check" />
          <span className="visually-hidden">{C.name}</span>
        </button>
      </div>
      <AccentBar inputRef={inputRef} onInsert={setText} />
      <div className="night__row">
        <MicButton
          onHeard={(heard) => answer(heard, 'speech')}
          onNotCaught={() => setMessage(C.notCaught)}
        />
        <p role="status" className="night__message">
          {message}
        </p>
        <button
          type="button"
          className="button button--quiet button--small night__help"
          onClick={() => dispatch({ type: 'help' })}
        >
          <Icon name="hint" /> {C.help}
        </button>
      </div>
    </form>
  );
}
