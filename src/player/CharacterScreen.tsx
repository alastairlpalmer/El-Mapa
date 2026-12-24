import { useEffect, useId, useRef, useState } from 'react';
import { getContent, renderSpanish, type LookOption } from '@/content';
import type { AddressForm, CharacterLook } from '@/engine/contracts';
import { PLAYER_NAME_MAX } from '@/engine/questRunner';
import { Avatar, type AvatarProps } from '@/player/Avatar';
import { finishedZones, lookKey, randomLook, type LookPart } from '@/player/look';
import { PLAYER_COPY as C } from '@/player/playerCopy';
import { usePlayerLook } from '@/player/usePlayer';
import { useLevel } from '@/progress/useProgress';
import { useGameStore } from '@/store/gameStore';
import { playSpanish, stopSpanish, useVoice } from '@/ui/audio';
import { AudioButtons } from '@/ui/components/AudioButtons';
import { bookContent } from '@/ui/contentLookup';
import { Icon } from '@/ui/icons';
import { useMouth } from '@/ui/useMouth';
import '@/player/player.css';

type Tab = keyof typeof C.tabs;
const TAB_PARTS: Record<Tab, readonly LookPart[]> = {
  name: [],
  face: ['skin', 'glasses', 'beard'],
  hair: ['hair', 'hairColour'],
  clothes: ['outfit', 'outfitColour'],
  hat: ['hat'],
  keepsake: ['keepsake'],
};
/** How a choice shows itself. No entry = a colour. */
const PART_VIEW: Partial<Record<LookPart, AvatarProps['view']>> = {
  hair: 'face',
  beard: 'face',
  glasses: 'face',
  outfit: 'clothes',
  hat: 'face',
  keepsake: 'chest',
};
/** How long the character smiles after a change. */
const SMILE_MS = 1100;

/**
 * The character screen. The player makes their own character with Spanish words, and the
 * character says each choice. All changes are saved when the screen closes.
 * `first`: the short form for a new player, after the two questions on the ticket.
 */
export function CharacterScreen({
  onClose,
  first = false,
}: {
  onClose: () => void;
  first?: boolean;
}) {
  const file = getContent().bundle.player?.data;
  const profile = useGameStore((s) => s.profile);
  const savePlayer = useGameStore((s) => s.savePlayer);
  const questProgress = useGameStore((s) => s.questProgress);
  const savedLook = usePlayerLook();
  const { level } = useLevel();

  const [look, setLook] = useState<CharacterLook>(savedLook);
  const [name, setName] = useState(profile?.playerName ?? '');
  const [form, setForm] = useState<AddressForm | null>(profile?.addressForm ?? null);
  const [tab, setTab] = useState<Tab>(first ? 'face' : 'name');
  const [said, setSaid] = useState<LookOption['line'] | null>(null);
  const [smile, setSmile] = useState(false);

  const values = { playerName: name.trim(), addressForm: form ?? 'm' };
  const spoken = said ? renderSpanish(said.es, values) : null;
  const playing = useVoice((s) => s.playing);
  const mouth = useMouth(playing && spoken !== null);

  const smileTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(smileTimer.current), []);
  const react = () => {
    setSmile(true);
    clearTimeout(smileTimer.current);
    smileTimer.current = setTimeout(() => setSmile(false), SMILE_MS);
  };

  const close = () => {
    stopSpanish();
    void savePlayer({
      playerName: name,
      ...(form ? { addressForm: form } : {}),
      character: look,
    });
    onClose();
  };
  const closeNow = useRef(close);
  useEffect(() => {
    closeNow.current = close;
  });
  const titleRef = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    titleRef.current?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      // Before the settings panel hears it: that panel would close too, and lose the changes.
      event.stopImmediatePropagation();
      closeNow.current();
    };
    window.addEventListener('keydown', onKey, { capture: true });
    return () => window.removeEventListener('keydown', onKey, { capture: true });
  }, []);

  if (!file) return null;

  const say = (option: LookOption, addressForm = values.addressForm) => {
    react();
    setSaid(option.line);
    void playSpanish({ speak: renderSpanish(option.line.es, { ...values, addressForm }) });
  };
  const choose = (part: LookPart, option: LookOption) => {
    setLook((now) => ({ ...now, [part]: option.id }));
    say(option);
  };

  const done = finishedZones(bookContent().zones, questProgress);
  /** Why the player does not have this choice yet. Null = the player has it. */
  const lockedBy = (option: LookOption): string | null => {
    if (option.level !== undefined && option.level > level) return C.levelLocked(option.level);
    if (option.zone === undefined || done.has(option.zone)) return null;
    return C.keepsakeLocked(bookContent().zones.find((z) => z.zone === option.zone)?.name.es ?? '');
  };
  const has = (part: LookPart, id: string) => {
    const option = file.parts.find((p) => p.id === part)?.options.find((o) => o.id === id);
    return option !== undefined && lockedBy(option) === null;
  };
  // Hair colour has no effect with no hair and no beard.
  const shows = (part: LookPart) =>
    part !== 'hairColour' ||
    look.beard !== 'none' ||
    (look.hair !== 'none' && look.hair !== 'scarf');
  const tabs = (Object.keys(C.tabs) as Tab[]).filter(
    (t) => !first || (t !== 'name' && t !== 'hat' && t !== 'keepsake'),
  );

  return (
    <div className="modal-backdrop modal-backdrop--centre" onClick={first ? undefined : close}>
      <section
        className="character"
        role="dialog"
        aria-modal="true"
        aria-labelledby="character-title"
        onClick={(event) => event.stopPropagation()}
      >
        <header className="character__head">
          <h2 id="character-title" ref={titleRef} tabIndex={-1}>
            {first ? C.firstTitle : C.title}
          </h2>
          {!first && (
            <button type="button" className="icon-button" aria-label={C.close} onClick={close}>
              <Icon name="close" />
            </button>
          )}
        </header>

        <div className="character__stage" data-look={lookKey(look)}>
          <Avatar look={look} view="figure" face={mouth ?? (smile ? 'happy' : 'rest')} lively />
          <div className="character__side">
            <div className="character__says" role="status">
              {spoken && said ? (
                <>
                  <span lang="es" className="character__es">
                    {spoken}
                  </span>
                  <span className="character__en">{said.en}</span>
                </>
              ) : (
                <span className="character__en">{first ? C.firstHelp : C.help}</span>
              )}
            </div>
            {spoken && <AudioButtons sound={{ speak: spoken }} size="small" />}
            <button
              type="button"
              className="button button--quiet button--small"
              onClick={() => {
                setLook(randomLook(look, has));
                setSaid(null);
                stopSpanish();
                react();
              }}
            >
              <Icon name="again" /> {C.surprise}
            </button>
          </div>
        </div>

        <div className="character__tabs" role="tablist" aria-label={C.tabsLabel}>
          {tabs.map((t) => (
            <button
              key={t}
              type="button"
              role="tab"
              id={`character-tab-${t}`}
              aria-selected={t === tab}
              aria-controls="character-page"
              className="character__tab"
              onClick={() => setTab(t)}
            >
              {C.tabs[t]}
            </button>
          ))}
        </div>

        <div
          key={tab}
          className="character__page"
          id="character-page"
          role="tabpanel"
          aria-labelledby={`character-tab-${tab}`}
        >
          {tab === 'name' && (
            <>
              <NameField name={name} onChange={setName} />
              <fieldset className="character__part">
                <legend>{C.address}</legend>
                <div className="character__options character__options--wide">
                  {file.address.map((option) => (
                    <OptionButton
                      key={option.id}
                      option={option}
                      chosen={form === option.id}
                      onChoose={() => {
                        const next = option.id === 'f' ? 'f' : 'm';
                        setForm(next);
                        say(option, next);
                      }}
                    />
                  ))}
                </div>
                <p className="character__help">{C.addressHelp}</p>
              </fieldset>
            </>
          )}
          {file.parts
            .filter((part) => TAB_PARTS[tab].includes(part.id as LookPart))
            .filter((part) => shows(part.id as LookPart))
            .map((part) => {
              const id = part.id as LookPart;
              const view = PART_VIEW[id];
              return (
                <fieldset key={id} className="character__part" data-part={id}>
                  <legend>
                    <span lang="es">{part.title.es}</span>{' '}
                    <span className="character__en">{part.title.en}</span>
                  </legend>
                  {id === 'hat' && <p className="character__help">{C.hatHelp}</p>}
                  {id === 'keepsake' && <p className="character__help">{C.keepsakeHelp}</p>}
                  <div className="character__options" data-kind={view ? 'picture' : 'colour'}>
                    {part.options
                      // A new player sees only what they can choose now.
                      .filter((option) => !first || option.level === undefined)
                      .map((option) => (
                        <OptionButton
                          key={option.id}
                          option={option}
                          chosen={look[id] === option.id}
                          locked={lockedBy(option)}
                          picture={
                            view ? (
                              <Avatar look={{ ...look, [id]: option.id }} view={view} />
                            ) : (
                              <span
                                className="swatch"
                                style={{ background: `var(--color-player-${option.id})` }}
                              />
                            )
                          }
                          onChoose={() => choose(id, option)}
                        />
                      ))}
                  </div>
                </fieldset>
              );
            })}
        </div>

        <button type="button" className="button character__done" onClick={close}>
          {first ? C.start : C.done}
        </button>
      </section>
    </div>
  );
}

function NameField({ name, onChange }: { name: string; onChange: (name: string) => void }) {
  const id = useId();
  return (
    <div className="character__name">
      <label htmlFor={id}>{C.name}</label>
      <input
        id={id}
        className="ticket__input"
        type="text"
        autoComplete="given-name"
        maxLength={PLAYER_NAME_MAX}
        value={name}
        aria-describedby={`${id}-help`}
        onChange={(event) => onChange(event.target.value)}
      />
      <p id={`${id}-help`} className="character__help">
        {name.trim() === '' ? C.nameEmpty : C.nameHelp}
      </p>
    </div>
  );
}

function OptionButton({
  option,
  chosen,
  locked = null,
  picture,
  onChoose,
}: {
  option: LookOption;
  chosen: boolean;
  /** What the player needs for this choice. Null = the player has it. */
  locked?: string | null;
  picture?: React.ReactNode;
  onChoose: () => void;
}) {
  return (
    <button
      type="button"
      className="look-option"
      data-option={option.id}
      aria-pressed={chosen}
      disabled={locked !== null}
      onClick={onChoose}
    >
      {picture}
      <span className="look-option__es" lang="es">
        {option.es}
      </span>
      <span className="look-option__en">
        {locked === null ? (
          option.en
        ) : (
          <>
            <Icon name="lock" /> {locked}
          </>
        )}
      </span>
    </button>
  );
}
