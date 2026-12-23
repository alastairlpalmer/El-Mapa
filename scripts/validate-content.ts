/**
 * Checks every file in content/. Run: npx tsx scripts/validate-content.ts
 * (or: npm run content:check). Exit code 1 if there is any error.
 *
 * Options:
 *   --verbose   list every warning (default: missing-asset warnings are only counted)
 */
import { loadContent } from '../src/content/load';
import type { ContentIssue } from '../src/content/validate';
import { summarizeContent } from '../src/content/validate';
import voiceFiles from '../src/content/voiceFiles.json';
import { findVoiceFile, type VoiceFiles } from '../src/content/voiceKey';
import { collectVoiceLines } from '../src/content/voiceLines';

const verbose = process.argv.includes('--verbose');

const content = loadContent();
const errors = content.issues.filter((issue) => issue.severity === 'error');
const warnings = content.issues.filter((issue) => issue.severity === 'warning');
const assetWarnings = warnings.filter((issue) => issue.rule === 'missing-asset');
const shownWarnings = verbose
  ? warnings
  : warnings.filter((issue) => issue.rule !== 'missing-asset');

function printIssues(issues: ContentIssue[]): void {
  const byFile = new Map<string, ContentIssue[]>();
  for (const issue of issues) {
    byFile.set(issue.file, [...(byFile.get(issue.file) ?? []), issue]);
  }
  for (const [file, fileIssues] of byFile) {
    console.log(`\n${file}`);
    for (const issue of fileIssues) {
      const where = issue.path === '' ? '(file)' : issue.path;
      console.log(`  ${issue.severity.toUpperCase()}  ${where}  [${issue.rule}]  ${issue.message}`);
    }
  }
}

console.log('Content check');
console.log('=============');

if (errors.length > 0) printIssues(errors);
if (shownWarnings.length > 0) printIssues(shownWarnings);
if (!verbose && assetWarnings.length > 0) {
  console.log(
    `\n${assetWarnings.length} asset files (art or audio) do not exist yet. Use --verbose to list them.`,
  );
}

const voiceLines = collectVoiceLines(content.bundle);
const noVoice = voiceLines.filter(
  (line) => findVoiceFile(voiceFiles as VoiceFiles, line.text, line.speaker) === null,
);
if (noVoice.length > 0) {
  console.log(`\n${noVoice.length} Spanish lines have no voice file. Run "npm run voices".`);
  if (verbose)
    for (const line of noVoice) console.log(`  ${line.speaker || 'narrator'}: ${line.text}`);
}

const summary = summarizeContent(content.bundle);
const taskTypes = Object.entries(summary.tasksByType)
  .sort(([a], [b]) => a.localeCompare(b))
  .map(([type, count]) => `${type} ${count}`)
  .join(', ');
const taskTotal = Object.values(summary.tasksByType).reduce((sum, n) => sum + n, 0);

console.log('\nSummary');
console.log(`  Files read:      ${content.fileCount}`);
console.log(`  Zones:           ${summary.zones}`);
console.log(`  Words:           ${summary.words}`);
console.log(`  Quests:          ${summary.questsReady} ready, ${summary.questsPlanned} planned`);
console.log(
  `  Voice files:     ${voiceLines.length - noVoice.length} of ${voiceLines.length} lines`,
);
console.log(`  Steps:           ${summary.steps} (${taskTotal} tasks)`);
console.log(`  Tasks by type:   ${taskTypes === '' ? '-' : taskTypes}`);
console.log(`  Letters:         ${summary.letters}`);
console.log(`  Postcards:       ${summary.postcards}`);
console.log(`  Grammar:         ${summary.grammarPowers} powers, ${summary.toolCards} tool cards`);
console.log(
  `  Review status:   ${summary.filesReviewed} reviewed, ${summary.filesNotReviewed} not reviewed (native speaker)`,
);
console.log(`\n${errors.length} errors, ${warnings.length} warnings`);

if (errors.length > 0) {
  console.log('Content check FAILED.');
  process.exit(1);
}
console.log('Content check passed.');
