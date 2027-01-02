import { useEffect, useRef, type ReactNode } from 'react';
import type { PlayerSettings } from '@/engine/contracts';
import { OPENING_COPY } from '@/opening/openingCopy';
import { rememberReducedMotion, useOpening } from '@/opening/openingStore';
import { PLAYER_COPY } from '@/player/playerCopy';
import { PlayerCard } from '@/player/PlayerCard';
import { useVolumeStore, VOLUMES } from '@/sound/settings';
import { useGameStore } from '@/store/gameStore';
import { COPY } from '@/ui/copy';
import { Icon, type IconName } from '@/ui/icons';
import { playSound, useSoundStore } from '@/ui/sfx';
import { useClockStore } from '@/score/clockStore';
import { SCORE_COPY } from '@/score/scoreCopy';
import { useQuickPaceStore } from '@/ui/quickPace';
import { useModal } from '@/ui/useModal';

const C = COPY.settings;

function Segmented<T extends string | number | boolean>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: { value: T; label: string }[];
  onChange: (value: T) => void;
}) {
  return (
    <div className="setting" role="group" aria-label={label}>
      <span className="setting__label">{label}</span>
      <span className="segmented">
        {options.map((o) => (
          <button
            key={String(o.value)}
            type="button"
            className="segmented__item"
            aria-pressed={o.value === value}
            onClick={() => onChange(o.value)}
          >
            {o.label}
          </button>
        ))}
      </span>
    </div>
  );
}

/** One card of the panel: an icon, a title and its settings. */
export function SettingsGroup({
  icon,
  title,
  children,
}: {
  icon: IconName;
  title: string;
  children: ReactNode;
}) {
  return (
    <section className="settings__card">
      <h3 className="settings__group">
        <Icon name={icon} />
        {title}
      </h3>
      {children}
    </section>
  );
}

const ON_OFF = [
  { value: true, label: 'On' },
  { value: false, label: 'Off' },
];

const VOLUME_OPTIONS = VOLUMES.map((value) => ({ value, label: C.volumes[value] }));

/** The gear panel: also the pause screen (screens.md S9, simple form for Phase 1). */
export function SettingsPanel({
  onClose,
  onFrontDoor,
  account,
  saveFile,
  about,
}: {
  onClose: () => void;
  onFrontDoor: (() => void) | null;
  account?: ReactNode;
  saveFile?: ReactNode;
  about?: ReactNode;
}) {
  const settings = useGameStore((s) => s.profile?.settings);
  const saveSettings = useGameStore((s) => s.saveSettings);
  const soundsOn = useSoundStore((s) => s.on);
  const setSoundsOn = useSoundStore((s) => s.setOn);
  const volumes = useVolumeStore();
  const quick = useQuickPaceStore();
  const clock = useClockStore();
  const opening = useOpening();
  const backRef = useRef<HTMLButtonElement>(null);
  const modalRef = useRef<HTMLDivElement>(null);
  useModal(modalRef);
  useEffect(() => {
    backRef.current?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  if (!settings) return null;
  const save = (patch: Partial<PlayerSettings>) => void saveSettings(patch);

  return (
    <div ref={modalRef} className="modal-backdrop" onClick={onClose}>
      <section
        className="settings"
        role="dialog"
        aria-modal="true"
        aria-labelledby="settings-title"
        onClick={(event) => event.stopPropagation()}
      >
        <header className="settings__head">
          <h2 id="settings-title">{C.title}</h2>
          <button type="button" className="icon-button" aria-label={C.close} onClick={onClose}>
            <Icon name="close" />
          </button>
        </header>
        <div className="settings__actions">
          <button ref={backRef} type="button" className="button settings__back" onClick={onClose}>
            {C.back}
          </button>
          {onFrontDoor && (
            <button type="button" className="button button--quiet" onClick={onFrontDoor}>
              {C.frontDoor}
            </button>
          )}
        </div>

        <SettingsGroup icon="person" title={PLAYER_COPY.title}>
          <PlayerCard />
        </SettingsGroup>

        <SettingsGroup icon="eye" title={C.comfort}>
          <Segmented
            label={C.reducedMotion}
            value={settings.reducedMotion}
            options={ON_OFF}
            onChange={(v) => save({ reducedMotion: v })}
          />
          <Segmented
            label={OPENING_COPY.setting}
            value={opening.on}
            options={ON_OFF}
            onChange={opening.setOn}
          />
          <p className="muted">{OPENING_COPY.settingHelp}</p>
          <Segmented
            label={C.highContrast}
            value={settings.highContrast}
            options={ON_OFF}
            onChange={(v) => save({ highContrast: v })}
          />
          <Segmented
            label={C.textSize}
            value={settings.textSize}
            options={(['small', 'standard', 'large'] as const).map((v) => ({
              value: v,
              label: C.textSizes[v],
            }))}
            onChange={(v) => save({ textSize: v })}
          />
          <Segmented
            label={C.captions}
            value={settings.captions}
            options={[
              { value: 'afterAnswer' as const, label: C.captionsAfter },
              { value: 'always' as const, label: C.captionsAlways },
            ]}
            onChange={(v) => save({ captions: v })}
          />
        </SettingsGroup>

        <SettingsGroup icon="play" title={C.sound}>
          <Segmented
            label={C.gameSounds}
            value={soundsOn}
            options={ON_OFF}
            onChange={(v) => {
              setSoundsOn(v);
              if (v) playSound('correct');
            }}
          />
          <Segmented
            label={C.music}
            value={volumes.music}
            options={VOLUME_OPTIONS}
            onChange={volumes.setMusic}
          />
          <Segmented
            label={C.places}
            value={volumes.places}
            options={VOLUME_OPTIONS}
            onChange={volumes.setPlaces}
          />
          <p className="muted">{C.quietForVoices}</p>
          <Segmented
            label={C.voiceSpeed}
            value={settings.audioRate}
            options={[
              { value: 1, label: C.voiceNormal },
              { value: 0.75, label: C.voiceSlower },
            ]}
            onChange={(v) => save({ audioRate: v })}
          />
          <p className="muted">{C.voicesMadeBy}</p>
        </SettingsGroup>

        <SettingsGroup icon="book" title={C.learning}>
          <Segmented label={C.quickPace} value={quick.on} options={ON_OFF} onChange={quick.setOn} />
          <p className="muted">{C.quickPaceHelp}</p>
          <Segmented
            label={SCORE_COPY.setting}
            value={clock.on}
            options={ON_OFF}
            onChange={clock.setOn}
          />
          <p className="muted">{SCORE_COPY.settingHelp}</p>
          <div className="setting">
            <span className="setting__label" id="new-words-label">
              {C.newWordsPerDay}
            </span>
            <span className="stepper" role="group" aria-labelledby="new-words-label">
              <button
                type="button"
                className="icon-button"
                aria-label="Fewer"
                disabled={settings.newWordsPerDay <= 5}
                onClick={() => save({ newWordsPerDay: settings.newWordsPerDay - 5 })}
              >
                <Icon name="minus" />
              </button>
              <output aria-live="polite">{settings.newWordsPerDay}</output>
              <button
                type="button"
                className="icon-button"
                aria-label="More"
                disabled={settings.newWordsPerDay >= 30}
                onClick={() => save({ newWordsPerDay: settings.newWordsPerDay + 5 })}
              >
                <Icon name="plus" />
              </button>
            </span>
          </div>
          <Segmented
            label={C.englishHints}
            value={settings.englishHints}
            options={[
              { value: 'onRequest' as const, label: C.englishAsk },
              { value: 'always' as const, label: C.englishAlways },
            ]}
            onChange={(v) => save({ englishHints: v })}
          />
        </SettingsGroup>

        {account && (
          <SettingsGroup icon="person" title={C.account}>
            {account}
          </SettingsGroup>
        )}
        {saveFile && (
          <SettingsGroup icon="save" title={C.saveFile}>
            {saveFile}
          </SettingsGroup>
        )}
        {about}
      </section>
    </div>
  );
}

/** Puts the comfort settings on <html>, where tokens.css reads them. */
export function useApplySettings(): void {
  const settings = useGameStore((s) => s.profile?.settings);
  useEffect(() => {
    if (!settings) return;
    const root = document.documentElement;
    root.dataset.textSize = settings.textSize;
    if (settings.highContrast) root.dataset.contrast = 'high';
    else delete root.dataset.contrast;
    if (settings.reducedMotion) root.dataset.motion = 'reduced';
    else delete root.dataset.motion;
    rememberReducedMotion(settings.reducedMotion);
  }, [settings]);
}
