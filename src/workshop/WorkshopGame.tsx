import { useEffect, useRef, useState } from 'react';
import type { WorkshopRule } from '@/content';
import { useModeStore } from '@/modes/modeStore';
import { XpGained } from '@/progress/XpGained';
import { useGameStore } from '@/store/gameStore';
import { AudioButtons } from '@/ui/components/AudioButtons';
import { Icon } from '@/ui/icons';
import { playSound } from '@/ui/sfx';
import { createRound, NO_WORKSHOP, openRules, saveAfter, starsOf } from '@/workshop/round';
import type { Round } from '@/workshop/round';
import { WORKSHOP_COPY as C } from '@/workshop/workshopCopy';
import { workshopFile } from '@/workshop/workshopData';
import { WorkshopRound } from '@/workshop/WorkshopRound';
import '@/modes/modes.css';
import '@/workshop/workshop.css';

type Screen =
  { kind: 'lobby' } | { kind: 'round'; round: Round; seed: number } | { kind: 'end'; round: Round };

const savedWorkshop = () => useGameStore.getState().profile?.settings.workshop ?? NO_WORKSHOP;

function newRound(rules: readonly WorkshopRule[], ruleId: string) {
  const seed = Math.floor(Math.random() * 2 ** 31);
  return { seed, round: createRound({ rules, ruleId, save: savedWorkshop(), seed }) };
}

/** El taller de palabras: choose a rule, learn it, and see the result. */
export function WorkshopGame() {
  const save = useGameStore((s) => s.profile?.settings.workshop ?? NO_WORKSHOP);
  const saveSettings = useGameStore((s) => s.saveSettings);
  const leave = useModeStore((s) => s.leave);
  const [screen, setScreen] = useState<Screen>({ kind: 'lobby' });
  const titleRef = useRef<HTMLHeadingElement>(null);
  const file = workshopFile();

  useEffect(() => titleRef.current?.focus(), [screen.kind]);
  if (!file) return null;

  const open = openRules(file.rules, save);
  const learned = file.rules.filter((r) => save.stars[r.id] !== undefined).length;

  function start(ruleId: string) {
    if (!file) return;
    const { seed, round } = newRound(file.rules, ruleId);
    if (round) setScreen({ kind: 'round', round, seed });
  }

  function finish(round: Round) {
    void saveSettings({ workshop: saveAfter(savedWorkshop(), round) });
    playSound('complete');
    setScreen({ kind: 'end', round });
  }

  if (screen.kind === 'round')
    return (
      <WorkshopRound
        key={screen.seed}
        first={screen.round}
        onEnd={finish}
        onLeave={() => setScreen({ kind: 'lobby' })}
      />
    );

  if (screen.kind === 'end') {
    const { rule } = screen.round;
    const next = open.find((r) => save.stars[r.id] === undefined);
    return (
      <div className="screen mode-end">
        <section
          className="panel mode-card"
          aria-labelledby="workshop-end"
          data-testid="workshop-end"
        >
          <h1 id="workshop-end" ref={titleRef} tabIndex={-1}>
            {C.done}
          </h1>
          <p className="workshop-rule">
            {rule.from} <Icon name="arrow" /> <span lang="es">{rule.to}</span>
          </p>
          <Stars count={starsOf(screen.round)} />
          <XpGained />
          <h2>{C.watch}</h2>
          <p>{rule.watch.text}</p>
          <ul className="workshop-watch">
            {rule.watch.examples.map((word) => (
              <li key={word.slug}>
                <span>
                  {word.from} <Icon name="arrow" /> <strong lang="es">{word.es}</strong>
                </span>
                <AudioButtons sound={{ speak: word.es }} size="small" labelSuffix={word.es} />
              </li>
            ))}
          </ul>
          <div className="mode-actions">
            {next && (
              <button type="button" className="button" onClick={() => start(next.id)}>
                {C.nextRule}
              </button>
            )}
            <button
              type="button"
              className={next ? 'button button--quiet' : 'button'}
              onClick={() => setScreen({ kind: 'lobby' })}
            >
              {C.back}
            </button>
            <button type="button" className="button button--quiet" onClick={leave}>
              {C.home}
            </button>
          </div>
        </section>
      </div>
    );
  }

  return (
    <div className="screen screen--centre">
      <section className="panel mode-card" aria-labelledby="workshop-title">
        <h1 id="workshop-title" ref={titleRef} tabIndex={-1} lang="es">
          {file.title.es}
        </h1>
        <p>{C.intro}</p>
        <h2>{C.choose}</h2>
        <p className="muted" data-testid="workshop-learned">
          {C.rules(learned, file.rules.length)}
        </p>
        <ul className="mode-places">
          {file.rules.map((rule) => {
            const stars = save.stars[rule.id];
            const isOpen = open.includes(rule);
            return (
              <li key={rule.id}>
                <button
                  type="button"
                  className="mode-place workshop-choice"
                  data-rule={rule.id}
                  disabled={!isOpen}
                  onClick={() => start(rule.id)}
                >
                  <span className="mode-place__name">
                    <span className="workshop-choice__rule">
                      {rule.from} <Icon name="arrow" />{' '}
                      {stars ? <span lang="es">{rule.to}</span> : C.unknown}
                    </span>
                    <small>{stars ? <Stars count={stars} /> : isOpen ? C.next : C.locked}</small>
                  </span>
                  {!isOpen && <Icon name="lock" className="workshop-choice__lock" />}
                </button>
              </li>
            );
          })}
        </ul>
        <div className="mode-actions">
          <button type="button" className="button button--quiet" onClick={leave}>
            {C.home}
          </button>
        </div>
      </section>
    </div>
  );
}

function Stars({ count }: { count: number }) {
  return (
    <span className="workshop-stars" role="img" aria-label={C.stars(count)}>
      {[1, 2, 3].map((n) => (
        <span key={n} data-on={n <= count || undefined}>
          <Icon name="star" />
        </span>
      ))}
    </span>
  );
}
