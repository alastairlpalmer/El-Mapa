import { useEffect, useRef, type CSSProperties } from 'react';
import { useRewardStore, type Reward } from '@/app/rewardStore';
import { useSceneStore } from '@/scenes/sceneStore';
import { useGameStore } from '@/store/gameStore';
import { wordText } from '@/ui/contentLookup';
import { playSound } from '@/ui/sfx';

/**
 * The reward for a new word (art bible 5.6): the word shows in gold above the panel,
 * its letters fly to the object, and the object gets its colour back.
 * It is decoration: the feedback banner says the same for a screen reader.
 */
export function WordReward() {
  const reward = useRewardStore((s) => s.reward);
  const rects = useSceneStore((s) => s.rects);
  const inTask = useGameStore((s) => s.phase === 'quest' && s.view?.kind === 'task');
  if (!reward || !inTask) return null;
  const rect = rects[reward.objectId];
  const word = wordText(reward.wordId);
  if (!rect || !word) return null;
  return (
    <FlyingWord
      key={reward.id}
      reward={reward}
      word={word}
      x={rect.x + rect.width / 2}
      y={rect.y + rect.height / 2}
    />
  );
}

function FlyingWord({
  reward,
  word,
  x,
  y,
}: {
  reward: Reward;
  word: string;
  x: number;
  y: number;
}) {
  const ref = useRef<HTMLParagraphElement>(null);
  const clear = useRewardStore((s) => s.clear);
  useEffect(() => playSound('restore'), []);

  // Above the panel, but never above the screen.
  const dock = document.querySelector('.dock')?.getBoundingClientRect().top ?? window.innerHeight;
  const letters = [...word];
  const middle = (letters.length - 1) / 2;
  const style = {
    '--fly-x': `${x - window.innerWidth / 2}px`,
    '--fly-y': `${y - (dock - 56)}px`,
    top: `${Math.max(dock - 56, 56)}px`,
  } as CSSProperties;

  return (
    <p
      ref={ref}
      className="word-reward"
      style={style}
      aria-hidden="true"
      lang="es"
      onAnimationEnd={(event) => {
        if (event.target === ref.current) clear(reward.id);
      }}
    >
      {letters.map((letter, i) => (
        <span
          key={i}
          className="word-reward__letter"
          style={{ '--letter': i, '--from-middle': i - middle } as CSSProperties}
        >
          {letter === ' ' ? '\u00a0' : letter}
        </span>
      ))}
    </p>
  );
}
