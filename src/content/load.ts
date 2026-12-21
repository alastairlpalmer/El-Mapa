/// <reference types="node" />
/**
 * Node-side content loader: reads the `content/` tree from disk.
 * Used by `scripts/validate-content.ts` and by the content tests.
 * Do NOT import this file in browser code; use `index.ts` there.
 */
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative, resolve, sep } from 'node:path';
import type { CheckedContent, RawContentFiles } from './parse';
import { checkContentFiles } from './parse';
import type { ContentIssue } from './validate';

export interface LoadOptions {
  /** Folder that holds the content tree. Default: "<cwd>/content". */
  contentDir?: string;
  /** Folder that holds "art/" and "audio/". Default: "<cwd>/assets". Missing assets give warnings. */
  assetsDir?: string;
  /** Set to false to skip the asset warnings. Default: true. */
  checkAssets?: boolean;
}

export interface LoadedContent extends CheckedContent {
  /** Number of JSON files read. */
  fileCount: number;
}

function listJsonFiles(dir: string): string[] {
  const out: string[] = [];
  for (const name of readdirSync(dir).sort()) {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) out.push(...listJsonFiles(full));
    else if (name.endsWith('.json')) out.push(full);
  }
  return out;
}

/** Reads every *.json file under contentDir. JSON syntax errors become issues. */
export function readContentFiles(
  contentDir: string,
  rootLabel = 'content',
): {
  files: RawContentFiles;
  issues: ContentIssue[];
} {
  const files: RawContentFiles = {};
  const issues: ContentIssue[] = [];
  if (!existsSync(contentDir)) {
    issues.push({
      severity: 'error',
      file: rootLabel,
      path: '',
      rule: 'missing-file',
      message: `content folder not found: ${contentDir}`,
    });
    return { files, issues };
  }
  for (const full of listJsonFiles(contentDir)) {
    const relPath = relative(contentDir, full).split(sep).join('/');
    try {
      files[relPath] = JSON.parse(readFileSync(full, 'utf8')) as unknown;
    } catch (cause) {
      const message = cause instanceof Error ? cause.message : String(cause);
      issues.push({
        severity: 'error',
        file: `${rootLabel}/${relPath}`,
        path: '',
        rule: 'json',
        message: `not valid JSON: ${message}`,
      });
    }
  }
  return { files, issues };
}

/** Reads, parses and checks all content. */
export function loadContent(options: LoadOptions = {}): LoadedContent {
  const contentDir = resolve(options.contentDir ?? join(process.cwd(), 'content'));
  const assetsDir = resolve(options.assetsDir ?? join(process.cwd(), 'assets'));
  const { files, issues: readIssues } = readContentFiles(contentDir);
  const checked = checkContentFiles(
    files,
    options.checkAssets === false
      ? {}
      : { assetExists: (assetPath) => existsSync(join(assetsDir, assetPath)) },
  );
  const issues = [...readIssues, ...checked.issues];
  return {
    bundle: checked.bundle,
    issues,
    ok: !issues.some((issue) => issue.severity === 'error'),
    fileCount: Object.keys(files).length + readIssues.filter((i) => i.rule === 'json').length,
  };
}
