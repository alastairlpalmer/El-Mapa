import { useEffect, useRef, useState } from 'react';
import { downloadFiles, loadOfflineList, missingFiles, type OfflineList } from '@/app/offlineFiles';
import { COPY } from '@/ui/copy';

const C = COPY.offline;
const MB = 1_000_000;

type State = 'idle' | 'loading' | 'done' | 'failed';

/** Settings: download all pictures and voices. Hidden when the device cannot save them. */
export function OfflineSection() {
  const [list, setList] = useState<OfflineList | null>(null);
  const [state, setState] = useState<State>('idle');
  const [saved, setSaved] = useState(0);
  const stopRef = useRef<AbortController | null>(null);

  useEffect(() => {
    let active = true;
    void (async () => {
      const found = await loadOfflineList();
      if (!active || !found) return;
      const missing = await missingFiles(found.files);
      if (!active) return;
      setList(found);
      setSaved(found.files.length - missing.length);
      if (missing.length === 0) setState('done');
    })();
    return () => {
      active = false;
      stopRef.current?.abort();
    };
  }, []);

  if (!list) return null;

  async function download(all: OfflineList) {
    const stop = new AbortController();
    stopRef.current = stop;
    setState('loading');
    const missing = await missingFiles(all.files);
    setSaved(all.files.length - missing.length);
    const ok = await downloadFiles(missing, () => setSaved((n) => n + 1), stop.signal);
    if (ok) setState('done');
    else setState(stop.signal.aborted ? 'idle' : 'failed');
  }

  return (
    <div className="save-file" data-testid="offline">
      <h4 className="save-file__title">{C.title}</h4>
      {state === 'done' ? (
        <p role="status">{C.done}</p>
      ) : (
        <>
          <p className="muted">{C.help(Math.round(list.bytes / MB))}</p>
          {state === 'loading' ? (
            <>
              <progress max={list.files.length} value={saved} aria-label={C.title} />
              <p className="muted">{C.progress(Math.floor((saved / list.files.length) * 100))}</p>
              <button
                type="button"
                className="button button--small button--quiet"
                onClick={() => stopRef.current?.abort()}
              >
                {C.stop}
              </button>
            </>
          ) : (
            <button
              type="button"
              className="button button--small button--quiet"
              onClick={() => void download(list)}
            >
              {C.download}
            </button>
          )}
          {state === 'failed' && <p role="alert">{C.failed}</p>}
        </>
      )}
    </div>
  );
}
