import { readdirSync, statSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import type { Plugin } from 'vite';

export const OFFLINE_LIST = 'offline-files.json';

/**
 * Writes `offline-files.json`: every picture and voice file with its total size.
 * The game reads it for "Download all files" (src/app/offlineFiles.ts).
 */
export function offlineFiles(publicDir: string, folders: readonly string[]): Plugin {
  return {
    name: 'el-mapa-offline-files',
    apply: 'build',
    generateBundle() {
      let bytes = 0;
      const files = folders.flatMap((folder) =>
        readdirSync(join(publicDir, folder), { recursive: true, withFileTypes: true })
          .filter((entry) => entry.isFile())
          .map((entry) => {
            const path = join(entry.parentPath, entry.name);
            bytes += statSync(path).size;
            return relative(publicDir, path).split(sep).join('/');
          }),
      );
      this.emitFile({
        type: 'asset',
        fileName: OFFLINE_LIST,
        source: JSON.stringify({ bytes, files: files.sort() }),
      });
    },
  };
}
