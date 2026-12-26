import { execFileSync } from 'node:child_process';
import { join } from 'node:path';
import type { Plugin } from 'vite';

/**
 * After the build: packs the voice files into bundles (scripts/voices/bundle.ts).
 * It runs in its own process, because it reads the content with the game's own code.
 */
export function voiceBundles(root: string): Plugin {
  let outDir = 'dist';
  return {
    name: 'el-mapa-voice-bundles',
    apply: 'build',
    configResolved(config) {
      outDir = join(config.root, config.build.outDir);
    },
    closeBundle() {
      execFileSync(
        join(root, 'node_modules', '.bin', 'tsx'),
        ['scripts/voices/bundle.ts', outDir],
        {
          cwd: root,
          stdio: 'inherit',
        },
      );
    },
  };
}
