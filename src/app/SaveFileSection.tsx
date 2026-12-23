import { useId, useRef, useState } from 'react';
import { sync } from '@/app/bootstrap';
import { db } from '@/store/db';
import { useGameStore } from '@/store/gameStore';
import { exportSave, importSave, SaveFormatError } from '@/store/saveMigration';
import { COPY } from '@/ui/copy';

const C = COPY.settings;

/** Settings: download the save as a JSON file, or load one (Phase 3). */
export function SaveFileSection() {
  const [message, setMessage] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const inputId = useId();

  async function download() {
    await useGameStore.getState().flush();
    const save = await exportSave(db);
    const blob = new Blob([JSON.stringify(save, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `el-mapa-save-${save.exportedAt.slice(0, 10)}.json`;
    link.click();
    URL.revokeObjectURL(url);
  }

  async function load(file: File) {
    if (!window.confirm(C.importWarn)) return;
    try {
      await useGameStore.getState().flush();
      await importSave(db, JSON.parse(await file.text()) as unknown);
      await useGameStore.getState().reload();
      void sync.syncNow();
      setMessage(C.imported);
    } catch (error) {
      setMessage(
        error instanceof SaveFormatError || error instanceof SyntaxError
          ? C.importFailed
          : String(error),
      );
    }
  }

  return (
    <div className="save-file">
      <p className="muted">{C.saveFileHelp}</p>
      <button type="button" className="button button--small" onClick={() => void download()}>
        {C.exportSave}
      </button>
      <label htmlFor={inputId} className="button button--small button--quiet">
        {C.importSave}
      </label>
      <input
        ref={inputRef}
        id={inputId}
        type="file"
        accept="application/json,.json"
        className="visually-hidden"
        data-testid="import-save"
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (file) void load(file);
          if (inputRef.current) inputRef.current.value = '';
        }}
      />
      <p role="status" className="muted">
        {message}
      </p>
    </div>
  );
}
