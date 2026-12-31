/**
 * Turns raw JSON (already read from disk or bundled by Vite) into a typed
 * ContentBundle, with one issue per schema error. Browser-safe (no node imports).
 *
 * Used by `load.ts` (Node: the check script and tests) and by `index.ts` (browser).
 */
import type { z } from 'zod';
import {
  GrammarFileSchema,
  PackFileSchema,
  PacksTextSchema,
  ChallengeFileSchema,
  EchoFileSchema,
  LanternFileSchema,
  MessagesFileSchema,
  TalkFileSchema,
  WorkshopFileSchema,
  LetterSchema,
  PlayerFileSchema,
  ProgressFileSchema,
  PostcardSchema,
  QuestSchema,
  OpeningFileSchema,
  VillageFileSchema,
  RecapsFileSchema,
  WordsFileSchema,
  ZoneFileSchema,
} from './schema';
import type { ContentBundle, ContentIssue, ValidateOptions, ZoneBundle } from './validate';
import { validateContent } from './validate';
import { expandPack, packIssues } from './packs';
import type { PackFile } from './schema';

/**
 * Raw content: path relative to the content root (with "/" separators,
 * e.g. "zones/zone1/words.json") -> parsed JSON value.
 */
export type RawContentFiles = Record<string, unknown>;

export interface ParsedContent {
  bundle: ContentBundle;
  /** Schema errors, plus warnings for files in unknown places. */
  issues: ContentIssue[];
}

/** ["steps", 3, "options", 0, "es"] -> "steps[3].options[0].es" */
export function formatJsonPath(path: readonly PropertyKey[]): string {
  let out = '';
  for (const part of path) {
    if (typeof part === 'number') out += `[${part}]`;
    else out += out === '' ? String(part) : `.${String(part)}`;
  }
  return out;
}

function schemaIssues(file: string, error: z.ZodError): ContentIssue[] {
  return error.issues.map((issue) => ({
    severity: 'error' as const,
    file,
    path: formatJsonPath(issue.path),
    rule: 'schema',
    message: issue.message,
  }));
}

const ZONE_FILE = /^zones\/zone([1-9]\d*)\/(.+)$/;

export function parseContentFiles(files: RawContentFiles, rootLabel = 'content'): ParsedContent {
  const issues: ContentIssue[] = [];
  const zones = new Map<number, ZoneBundle>();
  const bundle: ContentBundle = { zones: [] };
  const packs: { file: string; dirZone: number; data: PackFile }[] = [];

  const zoneFor = (dirZone: number): ZoneBundle => {
    let zone = zones.get(dirZone);
    if (!zone) {
      zone = { dirZone, quests: [], letters: [], postcards: [], broken: [] };
      zones.set(dirZone, zone);
    }
    return zone;
  };

  function parse<S extends z.ZodType>(
    file: string,
    schema: S,
    raw: unknown,
  ): z.output<S> | undefined {
    const result = schema.safeParse(raw);
    if (result.success) return result.data;
    issues.push(...schemaIssues(file, result.error));
    return undefined;
  }

  for (const relPath of Object.keys(files).sort()) {
    const raw = files[relPath];
    const file = `${rootLabel}/${relPath}`;

    if (relPath === 'grammar/powers.json') {
      const data = parse(file, GrammarFileSchema, raw);
      if (data) bundle.grammar = { file, data };
      else bundle.grammarBroken = true;
      continue;
    }

    if (relPath === 'echo/echo.json') {
      const data = parse(file, EchoFileSchema, raw);
      if (data) bundle.echo = { file, data };
      continue;
    }

    if (relPath === 'story/recaps.json') {
      const data = parse(file, RecapsFileSchema, raw);
      if (data) bundle.recaps = { file, data };
      continue;
    }

    if (relPath === 'story/opening.json') {
      const data = parse(file, OpeningFileSchema, raw);
      if (data) bundle.opening = { file, data };
      continue;
    }

    if (relPath === 'village/village.json') {
      const data = parse(file, VillageFileSchema, raw);
      if (data) bundle.village = { file, data };
      continue;
    }

    if (relPath === 'packs/packs.json') {
      const data = parse(file, PacksTextSchema, raw);
      if (data) bundle.packText = { file, data };
      continue;
    }

    if (relPath === 'challenge/challenge.json') {
      const data = parse(file, ChallengeFileSchema, raw);
      if (data) bundle.challenge = { file, data };
      continue;
    }

    if (relPath === 'lantern/lantern.json') {
      const data = parse(file, LanternFileSchema, raw);
      if (data) bundle.lantern = { file, data };
      continue;
    }

    if (relPath === 'messages/messages.json') {
      const data = parse(file, MessagesFileSchema, raw);
      if (data) bundle.messages = { file, data };
      continue;
    }

    if (relPath === 'talk/talk.json') {
      const data = parse(file, TalkFileSchema, raw);
      if (data) bundle.talk = { file, data };
      continue;
    }

    if (relPath === 'workshop/workshop.json') {
      const data = parse(file, WorkshopFileSchema, raw);
      if (data) bundle.workshop = { file, data };
      continue;
    }

    if (relPath === 'player/player.json') {
      const data = parse(file, PlayerFileSchema, raw);
      if (data) bundle.player = { file, data };
      continue;
    }

    if (relPath === 'progress/progress.json') {
      const data = parse(file, ProgressFileSchema, raw);
      if (data) bundle.progress = { file, data };
      continue;
    }

    const match = ZONE_FILE.exec(relPath);
    if (!match) {
      issues.push({
        severity: 'warning',
        file,
        path: '',
        rule: 'unknown-file',
        message: 'this file is not in a known place and is not checked',
      });
      continue;
    }
    const zone = zoneFor(Number(match[1]));
    const rest = match[2] ?? '';

    if (rest === 'zone.json') {
      const data = parse(file, ZoneFileSchema, raw);
      if (data) zone.zone = { file, data };
      else zone.broken?.push('zone');
    } else if (rest === 'words.json') {
      const data = parse(file, WordsFileSchema, raw);
      if (data) zone.words = { file, data };
      else zone.broken?.push('words');
    } else if (/^quests\/[^/]+\.json$/.test(rest)) {
      const data = parse(file, QuestSchema, raw);
      if (data) zone.quests.push({ file, data });
      else zone.broken?.push('quests');
    } else if (/^packs\/[^/]+\.json$/.test(rest)) {
      const data = parse(file, PackFileSchema, raw);
      if (data) packs.push({ file, dirZone: zone.dirZone, data });
      else zone.broken?.push('quests');
    } else if (/^letters\/[^/]+\.json$/.test(rest)) {
      const data = parse(file, LetterSchema, raw);
      if (data) zone.letters.push({ file, data });
      else zone.broken?.push('letters');
    } else if (/^postcards\/[^/]+\.json$/.test(rest)) {
      const data = parse(file, PostcardSchema, raw);
      if (data) zone.postcards.push({ file, data });
      else zone.broken?.push('postcards');
    } else {
      issues.push({
        severity: 'warning',
        file,
        path: '',
        rule: 'unknown-file',
        message: 'this file is not in a known place and is not checked',
      });
    }
  }

  // Word packs become quests, words and zone entries, after all zone files are read.
  for (const pack of packs) {
    const zone = zoneFor(pack.dirZone);
    for (const issue of packIssues(pack.data)) {
      issues.push({ severity: 'error', file: pack.file, rule: 'pack', ...issue });
    }
    if (!bundle.packText) {
      issues.push({
        severity: 'error',
        file: pack.file,
        path: '',
        rule: 'pack',
        message: 'a word pack needs content/packs/packs.json',
      });
      continue;
    }
    const { quest, words, entry } = expandPack(pack.data, bundle.packText.data);
    zone.quests.push({ file: pack.file, data: quest });
    if (pack.data.chat) {
      const { id, speaker, chat } = pack.data;
      (bundle.packChats ??= []).push({ id, zone: pack.dirZone, speaker, chat });
    }
    if (zone.words) zone.words.data.words.push(...words);
    if (zone.zone) zone.zone.data.quests.push(entry);
  }

  bundle.zones = [...zones.values()].sort((a, b) => a.dirZone - b.dirZone);
  return { bundle, issues };
}

export interface CheckedContent extends ParsedContent {
  /** true if there is no issue with severity "error". */
  ok: boolean;
}

/** Schema checks, then cross-file checks. */
export function checkContentFiles(
  files: RawContentFiles,
  options: ValidateOptions & { rootLabel?: string } = {},
): CheckedContent {
  const { bundle, issues } = parseContentFiles(files, options.rootLabel);
  const all = [...issues, ...validateContent(bundle, options)];
  return { bundle, issues: all, ok: !all.some((issue) => issue.severity === 'error') };
}
