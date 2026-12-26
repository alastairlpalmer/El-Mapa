import { useEffect, useState } from 'react';
import { useNewVersion } from '@/app/outdated';
import { useSceneStore } from '@/scenes/sceneStore';
import { useVoice } from '@/ui/audio';
import { COPY } from '@/ui/copy';
import { Icon } from '@/ui/icons';

const C = COPY.problem;
const reload = () => window.location.reload();

/** The game cannot go on: what happened, and one button to start again. */
export function ProblemPanel({ message, details }: { message: string; details: string | null }) {
  return (
    <section className="problem" role="alert" aria-labelledby="problem-title">
      <span className="problem__compass" aria-hidden="true" />
      <h1 id="problem-title">{C.title}</h1>
      <p>{message}</p>
      <button type="button" className="button" onClick={reload}>
        {C.retry}
      </button>
      {details && (
        <details className="problem__details">
          <summary>{C.details}</summary>
          <p>{details}</p>
        </details>
      )}
    </section>
  );
}

function useOnline(): boolean {
  const [online, setOnline] = useState(() => navigator.onLine);
  useEffect(() => {
    const update = () => setOnline(navigator.onLine);
    window.addEventListener('online', update);
    window.addEventListener('offline', update);
    return () => {
      window.removeEventListener('online', update);
      window.removeEventListener('offline', update);
    };
  }, []);
  return online;
}

/** Small notes in the top left corner: what does not work now. The game goes on. */
export function StatusChips() {
  const online = useOnline();
  const noPictures = useSceneStore((s) => s.status === 'error');
  const newVersion = useNewVersion((s) => s.ready);
  const noVoice = useVoice((s) => s.silent);
  return (
    <div className="status-chips" role="status">
      {!online && (
        <p className="status-chip">
          <Icon name="offline" />
          {C.offline}
        </p>
      )}
      {newVersion && (
        <p className="status-chip" data-testid="new-version">
          {C.newVersion}
          <button type="button" className="link-button" onClick={reload}>
            {C.reload}
          </button>
        </p>
      )}
      {noVoice && online && !newVersion && (
        <p className="status-chip" data-testid="voice-silent">
          {C.noVoice}
          <button type="button" className="link-button" onClick={reload}>
            {C.reload}
          </button>
        </p>
      )}
      {noPictures && (
        <p className="status-chip">
          {C.pictures}
          <button type="button" className="link-button" onClick={reload}>
            {C.reload}
          </button>
        </p>
      )}
    </div>
  );
}
