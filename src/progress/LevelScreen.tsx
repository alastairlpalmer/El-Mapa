import { useEffect, useRef, useState } from 'react';
import { usePlayerLook } from '@/player/usePlayer';
import { LevelBadge, LevelBar } from '@/progress/LevelBar';
import { PROGRESS_COPY as C } from '@/progress/progressCopy';
import { RewardPicture } from '@/progress/RewardPicture';
import type { LevelReward } from '@/progress/rewards';
import { allRewards, useLevel, useLevelsSave, useTitle } from '@/progress/useProgress';
import { XP } from '@/progress/xp';
import { useGameStore } from '@/store/gameStore';
import { playSpanish, stopSpanish } from '@/ui/audio';
import { Icon } from '@/ui/icons';
import { useModal } from '@/ui/useModal';

const RULES: readonly (readonly [text: string, xp: number])[] = [
  [C.rules.boss, XP.quest.boss],
  [C.rules.main, XP.quest.main],
  [C.rules.culture, XP.quest.culture],
  [C.rules.side, XP.quest.side],
  [C.rules.star, XP.star],
  [C.rules.finish, XP.finish],
  [C.rules.accurate, XP.accurate],
  [C.rules.newWord, XP.newWord],
  [C.rules.practised, XP.practised],
  [C.rules.minute, XP.minute],
];

/** The level page: the bar, all rewards, and how to get XP. */
export function LevelScreen({ onClose }: { onClose: () => void }) {
  const { level, xp, into, needed } = useLevel();
  const save = useLevelsSave();
  const title = useTitle(level);
  const look = usePlayerLook();
  const saveSettings = useGameStore((s) => s.saveSettings);
  const savePlayer = useGameStore((s) => s.savePlayer);
  // The level that the player saw before this visit: its marks stay until the page closes.
  const [seenBefore] = useState(save.seen);
  const [said, setSaid] = useState<LevelReward['line'] | null>(null);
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
  useEffect(() => {
    if (save.seen !== level) void saveSettings({ levels: { ...save, seen: level } });
  }, [level, save, saveSettings]);

  const rewards = allRewards();
  const have = rewards.filter((r) => r.level <= level).length;
  const isOn = (r: LevelReward) =>
    r.kind === 'home' ? !save.hidden.includes(r.id) : look[r.part] === r.id;
  const stateText = (r: LevelReward, on: boolean) =>
    r.kind === 'home' ? (on ? C.state.inHouse : C.state.putBack) : on ? C.state.worn : C.state.wear;

  function use(r: LevelReward) {
    const on = isOn(r);
    if (r.kind === 'home') {
      const hidden = on ? [...save.hidden, r.id] : save.hidden.filter((id) => id !== r.id);
      void saveSettings({ levels: { ...save, hidden } });
    } else if (!on) {
      void savePlayer({ character: { ...look, [r.part]: r.id } });
    } else if (r.part === 'hat') {
      void savePlayer({ character: { ...look, hat: 'none' } });
    }
    // Clothes that are on stay on: the character screen has the others.
    if (on && (r.kind === 'home' || r.part === 'hat')) {
      setSaid(null);
      stopSpanish();
      return;
    }
    setSaid(r.line);
    void playSpanish({ speak: r.line.es });
  }

  return (
    <div ref={modalRef} className="modal-backdrop modal-backdrop--centre" onClick={onClose}>
      <section
        className="book level-page"
        role="dialog"
        aria-modal="true"
        aria-labelledby="level-title"
        onClick={(event) => event.stopPropagation()}
      >
        <header className="settings__head">
          <h2 id="level-title">{C.title}</h2>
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
          <div className="level-page__now">
            <LevelBadge level={level} />
            <div>
              <p className="level-page__name">
                <span lang="es">{title.es}</span> <small>{title.en}</small>
              </p>
              <LevelBar from={into / needed} to={into / needed} />
              <p className="level-page__xp">
                <span>
                  {C.level(level)} · {C.toNext(needed - into, level + 1)}
                </span>
                <span>{C.total(xp)}</span>
              </p>
            </div>
          </div>

          <h3 className="book__subhead">
            {C.rewards} <small>{C.rewardCount(have, rewards.length)}</small>
          </h3>
          <p className="book__help" role="status">
            {said ? (
              <>
                <strong lang="es">{said.es}</strong> {said.en}
              </>
            ) : (
              C.rewardsHelp
            )}
          </p>
          <ul className="level-page__rewards">
            {rewards.map((r) => {
              const open = r.level <= level;
              const on = open && isOn(r);
              return (
                <li key={r.key}>
                  <button
                    type="button"
                    className="look-option"
                    data-reward={r.key}
                    aria-pressed={on}
                    disabled={!open}
                    onClick={() => use(r)}
                  >
                    {open && r.level > seenBefore && (
                      <span className="level-button__new">{C.fresh}</span>
                    )}
                    <RewardPicture reward={r} />
                    <span className="look-option__es" lang="es">
                      {r.es}
                    </span>
                    <span className="look-option__en">{r.en}</span>
                    <span className="look-option__en level-page__state">
                      {open ? (
                        stateText(r, on)
                      ) : (
                        <>
                          <Icon name="lock" /> {C.level(r.level)}
                        </>
                      )}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>

          <h3 className="book__subhead">{C.how}</h3>
          <dl className="level-page__rules">
            {RULES.map(([text, amount]) => (
              <div key={text}>
                <dt>{text}</dt>
                <dd>{C.gain(amount)}</dd>
              </div>
            ))}
          </dl>
          <p className="book__help">{C.note}</p>
        </div>
      </section>
    </div>
  );
}
