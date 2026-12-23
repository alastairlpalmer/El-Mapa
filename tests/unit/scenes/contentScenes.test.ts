import { readdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { getSceneDef } from '@/scenes/defs';

const ZONES = resolve(__dirname, '../../../content/zones');

function scenesIn(value: unknown, found: Set<string>): Set<string> {
  if (Array.isArray(value)) for (const item of value) scenesIn(item, found);
  else if (value !== null && typeof value === 'object') {
    for (const [key, child] of Object.entries(value)) {
      if (key === 'scene' && typeof child === 'string') found.add(child);
      else scenesIn(child, found);
    }
  }
  return found;
}

describe('scenes used by content', () => {
  it('has a scene definition for every scene in every quest of every zone', () => {
    const used = new Set<string>();
    for (const zone of readdirSync(ZONES)) {
      const dir = resolve(ZONES, zone, 'quests');
      for (const file of readdirSync(dir)) {
        scenesIn(JSON.parse(readFileSync(resolve(dir, file), 'utf8')), used);
      }
    }
    expect(used.size).toBeGreaterThan(10);
    for (const id of used) expect(getSceneDef(id), id).toBeDefined();
  });
});
