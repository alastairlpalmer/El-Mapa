/** Prints every Spanish line that needs a voice, as JSON. Used by make.py. */
import { loadContent } from '../../src/content/load';
import { collectVoiceLines } from '../../src/content/voiceLines';

const content = loadContent({ checkAssets: false });
if (!content.ok) throw new Error('Content has errors. Run "npm run content:check" first.');
process.stdout.write(JSON.stringify(collectVoiceLines(content.bundle)));
