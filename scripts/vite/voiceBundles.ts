import { execFileSync } from 'node:child_process';
import { join } from 'node:path';
import type { Plugin } from 'vite';

/**
 * After the build: writes the index of the voice bundles and removes the single voice
 * files (scripts/voices/bundle.ts). The bundles themselves are in R2.
 */
export function voiceBundles(root: string): Plugin {
  let outDir = 'dist';
  let mode = 'production';
  return {
    name: 'el-mapa-voice-bundles',
    apply: 'build',
    configResolved(config) {
      outDir = join(config.root, config.build.outDir);
      mode = config.mode;
    },
    closeBundle() {
      execFileSync(
        join(root, 'node_modules', '.bin', 'tsx'),
        ['scripts/voices/bundle.ts', outDir, mode],
        {
          cwd: root,
          stdio: 'inherit',
        },
      );
    },
  };
}
