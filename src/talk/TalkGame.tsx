import { useEffect, useMemo, useRef, useState } from 'react';
import { zoneName } from '@/lantern/lanternData';
import { useModeStore } from '@/modes/modeStore';
import { XpGained } from '@/progress/XpGained';
import { useGameStore } from '@/store/gameStore';
import { meet, NO_TALKS, personalChat, saveAfter, startTalk, type Talk } from '@/talk/talk';
import { TALK_COPY as C } from '@/talk/talkCopy';
import { talkFile, talkRegions, type TalkRegion } from '@/talk/talkData';
import { TalkLog } from '@/talk/TalkLog';
import { TalkScreen } from '@/talk/TalkScreen';
import { assetUrl } from '@/ui/asset';
import { regionPicture } from '@/ui/bookArt';
import { Portrait } from '@/ui/components/Portrait';
import { characterName } from '@/ui/contentLookup';
import { Icon } from '@/ui/icons';
import { playSound } from '@/ui/sfx';
import '@/modes/modes.css';
import '@/talk/talk.css';

type Screen =
  | { kind: 'lobby' }
  | { kind: 'talk'; talk: Talk; zone: number; key: number }
  | { kind: 'end'; talk: Talk; zone: number };

const savedTalks = () => useGameStore.getState().profile?.settings.talk ?? NO_TALKS;

/** A random person of the region, in one of their places. The second meeting has a new key. */
function meetIn(region: TalkRegion, last: string | null) {
  const saved = savedTalks();
  const chat = meet(region.chats, saved, last);
  if (!chat) return null;
  const scenes = region.scenes.get(chat.who) ?? [];
  const player = useGameStore.getState().profile ?? {};
  return {
    scene: scenes[Math.floor(Math.random() * scenes.length)] ?? null,
    talk: startTalk(personalChat(chat, player), saved.done.includes(chat.id)),
    key: Date.now(),
  };
}

/** Go into a place, meet a random person, and talk. */
export function TalkGame() {
  const save = useGameStore((s) => s.profile?.settings.talk ?? NO_TALKS);
  const questProgress = useGameStore((s) => s.questProgress);
  const saveSettings = useGameStore((s) => s.saveSettings);
  const recordPractice = useGameStore((s) => s.recordPractice);
  const goTo = useModeStore((s) => s.goTo);
  const leave = useModeStore((s) => s.leave);
  const [screen, setScreen] = useState<Screen>({ kind: 'lobby' });
  const [last, setLast] = useState<string | null>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const regions = useMemo(() => talkRegions(questProgress), [questProgress]);
  const file = talkFile();

  useEffect(() => titleRef.current?.focus(), [screen.kind]);
  if (!file) return null;

  function start(region: TalkRegion | undefined) {
    const met = region && meetIn(region, last);
    if (!met) return;
    const { who } = met.talk.chat;
    goTo(met.scene, who);
    setLast(who);
    setScreen({ kind: 'talk', zone: region.zone, ...met });
  }

  function finish(talk: Talk, zone: number, startedAt: string) {
    void saveSettings({ talk: saveAfter(savedTalks(), talk.chat.id) });
    recordPractice({
      kind: 'speak',
      startedAt,
      words: talk.turns,
      accuracy: talk.clean / talk.turns,
    });
    playSound('complete');
    setScreen({ kind: 'end', talk, zone });
  }

  function toLobby() {
    goTo(null);
    setScreen({ kind: 'lobby' });
  }

  if (screen.kind === 'talk') {
    return (
      <TalkScreen
        key={screen.key}
        first={screen.talk}
        puzzled={file.puzzled}
        onEnd={(talk, startedAt) => finish(talk, screen.zone, startedAt)}
        onLeave={toLobby}
      />
    );
  }

  if (screen.kind === 'end') {
    const { talk } = screen;
    return (
      <div className="screen mode-end">
        <section
          className="panel mode-card"
          aria-labelledby="talk-end-title"
          data-testid="talk-end"
          data-chat={talk.chat.id}
        >
          <header className="talk-end__head">
            <Portrait speaker={talk.chat.who} mood="happy" />
            <div>
              <h1 id="talk-end-title" ref={titleRef} tabIndex={-1}>
                {C.end(characterName(talk.chat.who))}
              </h1>
              <p>{C.clean(talk.clean, talk.turns)}</p>
            </div>
          </header>
          <XpGained />
          <div className="mode-actions talk-end__actions">
            <button
              type="button"
              className="button"
              data-testid="talk-next"
              onClick={() => start(regions.find((r) => r.zone === screen.zone))}
            >
              {C.next}
            </button>
            <button type="button" className="button button--quiet" onClick={toLobby}>
              {C.back}
            </button>
            <button type="button" className="button button--quiet" onClick={leave}>
              {C.home}
            </button>
          </div>
          <h2>{C.said}</h2>
          <TalkLog log={talk.log} who={talk.chat.who} />
        </section>
      </div>
    );
  }

  return (
    <div className="screen screen--centre">
      <section className="panel mode-card" aria-labelledby="talk-title">
        <h1 id="talk-title" ref={titleRef} tabIndex={-1} lang="es">
          {file.title.es}
        </h1>
        <p>{C.intro}</p>
        <h2>{C.choose}</h2>
        <ul className="mode-places">
          {regions.map((region) => {
            const picture = regionPicture(region.zone);
            const known = region.chats.filter((c) => save.done.includes(c.id)).length;
            return (
              <li key={region.zone}>
                <button
                  type="button"
                  className="mode-place"
                  data-zone={region.zone}
                  onClick={() => start(region)}
                >
                  {picture && <img src={assetUrl(picture)} alt="" />}
                  <span className="mode-place__name">
                    <span lang="es">{zoneName(region.zone)}</span>
                    <small>
                      {C.people(region.scenes.size)} · {C.talks(known, region.chats.length)}
                    </small>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
        <p className="muted">{C.more}</p>
        <div className="mode-actions">
          <button type="button" className="button button--quiet" onClick={leave}>
            <Icon name="close" /> {C.home}
          </button>
        </div>
      </section>
    </div>
  );
}
