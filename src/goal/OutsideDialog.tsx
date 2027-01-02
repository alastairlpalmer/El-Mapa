import { useEffect, useRef, useState } from 'react';
import type { StudyKind } from '@/engine/contracts';
import { GOAL_COPY } from '@/goal/goalCopy';
import { localDate } from '@/learner/stats';
import { withOutside, withoutOutside } from '@/learner/studyKinds';
import { useGameStore } from '@/store/gameStore';
import { Icon } from '@/ui/icons';
import { useModal } from '@/ui/useModal';
import '@/goal/goal.css';

const C = GOAL_COPY.outside;
const KINDS = ['listen', 'speak', 'new', 'review'] as const satisfies readonly StudyKind[];
const MINUTES = [5, 10, 15, 20, 30, 45, 60] as const;

/** Adds Spanish outside the app to today. `about` 'listen' = it opened for the listening block. */
export function OutsideDialog({
  about,
  onWell,
  onClose,
}: {
  about: 'listen' | 'speak' | 'any';
  onWell: (() => void) | null;
  onClose: () => void;
}) {
  const study = useGameStore((s) => s.profile?.settings.study);
  const saveSettings = useGameStore((s) => s.saveSettings);
  const [kind, setKind] = useState<StudyKind>(about === 'speak' ? 'speak' : 'listen');
  const [minutes, setMinutes] = useState<number>(15);
  const closeRef = useRef<HTMLButtonElement>(null);
  const modalRef = useRef<HTMLDivElement>(null);
  useModal(modalRef);
  useEffect(() => {
    closeRef.current?.focus();
    const onKey = (event: KeyboardEvent) => event.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const now = new Date();
  const day = localDate(now.toISOString(), now.getTimezoneOffset());
  const today = (study?.outside ?? []).filter((entry) => entry.day === day);
  const add = () =>
    void saveSettings({
      study: withOutside(study, { id: crypto.randomUUID(), day, kind, minutes }),
    });
  const listening = about === 'listen';

  return (
    <div ref={modalRef} className="modal-backdrop modal-backdrop--centre" onClick={onClose}>
      <section
        className="settings outside"
        role="dialog"
        aria-modal="true"
        aria-labelledby="outside-title"
        data-testid="outside"
        onClick={(event) => event.stopPropagation()}
      >
        <header className="settings__head">
          <h2 id="outside-title">{listening ? C.listenTitle : C.title}</h2>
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
        <p>{listening ? C.listenHelp : C.help}</p>
        {listening && onWell && (
          <button type="button" className="button" onClick={onWell}>
            {C.well}
          </button>
        )}
        <Choice
          name="outside-kind"
          legend={C.kind}
          options={KINDS.map((k) => ({ value: k, label: C.kinds[k] }))}
          value={kind}
          onChange={setKind}
        />
        <Choice
          name="outside-minutes"
          legend={C.minutes}
          options={MINUTES.map((m) => ({ value: m, label: String(m) }))}
          value={minutes}
          onChange={setMinutes}
        />
        <button type="button" className="button" data-testid="add-outside" onClick={add}>
          {C.add(minutes)}
        </button>
        <h3 className="book__subhead">{C.today}</h3>
        <ul className="outside__list" aria-live="polite">
          {today.length === 0 && <li>{C.none}</li>}
          {today.map((entry) => (
            <li key={entry.id}>
              <span>
                {C.kinds[entry.kind]} · {GOAL_COPY.blocks.left(entry.minutes)}
              </span>
              <button
                type="button"
                className="button button--quiet"
                onClick={() => void saveSettings({ study: withoutOutside(study, entry.id) })}
              >
                {C.remove}
              </button>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

function Choice<T extends string | number>({
  legend,
  name,
  options,
  value,
  onChange,
}: {
  legend: string;
  name: string;
  options: readonly { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <fieldset className="fluency__choice">
      <legend>{legend}</legend>
      {options.map((o) => (
        <label key={o.value}>
          <input
            type="radio"
            name={name}
            checked={o.value === value}
            onChange={() => onChange(o.value)}
          />
          {o.label}
        </label>
      ))}
    </fieldset>
  );
}
