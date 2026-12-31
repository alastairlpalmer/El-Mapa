/// <reference types="vite/client" />
/**
 * Browser entry for content. Vite bundles every JSON file under `content/`
 * at build time; this module parses them with the Zod schemas.
 *
 *   import { getContent } from '@/content';
 *   const { bundle } = getContent();
 *
 * The build already runs `npm run content:check`, so errors here mean the
 * check was skipped. Node code (scripts, tests) uses `load.ts` instead.
 */
import type { CheckedContent, RawContentFiles } from './parse';
import { checkContentFiles } from './parse';
import type { Letter, Quest, Word } from './schema';

export * from './schema';
export * from './template';
export type { ContentBundle, ContentIssue, PackChat, Sourced, ZoneBundle } from './validate';
export { normalizeText, practisedWords } from './validate';

const CONTENT_ROOT = '../../content/';

let cached: CheckedContent | undefined;

/** All content, parsed and checked. The result is cached. */
export function getContent(): CheckedContent {
  if (cached) return cached;
  const modules = import.meta.glob('../../content/**/*.json', { eager: true, import: 'default' });
  const files: RawContentFiles = {};
  for (const [path, value] of Object.entries(modules)) {
    files[path.startsWith(CONTENT_ROOT) ? path.slice(CONTENT_ROOT.length) : path] = value;
  }
  cached = checkContentFiles(files);
  return cached;
}

/** Like getContent(), but throws if any content file has an error. */
export function requireContent(): CheckedContent {
  const content = getContent();
  if (!content.ok) {
    const first = content.issues.find((issue) => issue.severity === 'error');
    throw new Error(
      `Content has errors. Run "npm run content:check". First error: ${first?.file ?? ''} ${first?.path ?? ''} ${first?.message ?? ''}`,
    );
  }
  return content;
}

/** Lookup tables by id, for the engine. */
export interface ContentIndex {
  words: Map<string, Word>;
  quests: Map<string, Quest>;
  letters: Map<string, Letter>;
}

export function indexContent(content: CheckedContent = getContent()): ContentIndex {
  const index: ContentIndex = { words: new Map(), quests: new Map(), letters: new Map() };
  for (const zone of content.bundle.zones) {
    for (const word of zone.words?.data.words ?? []) index.words.set(word.id, word);
    for (const quest of zone.quests) index.quests.set(quest.data.id, quest.data);
    for (const letter of zone.letters) index.letters.set(letter.data.id, letter.data);
  }
  return index;
}
