import type { Message, MessagesFile, Stamp } from '@/content';
import { getContent } from '@/content';
import type { QuestProgress } from '@/engine/contracts';
import { openMessages, zoneOfMessage } from '@/messages/run';

export function messagesFile(): MessagesFile | null {
  return getContent().bundle.messages?.data ?? null;
}

export interface Region {
  zone: number;
  messages: Message[];
}

/** The open messages of each zone that has enough people for a round. The newest zone is first. */
export function openRegions(file: MessagesFile, questProgress: readonly QuestProgress[]): Region[] {
  const done = new Set(questProgress.filter((q) => q.status === 'completed').map((q) => q.questId));
  const open = openMessages(file.messages, done);
  const zones = [...new Set(open.map(zoneOfMessage))].sort((a, b) => b - a);
  return zones
    .map((zone) => ({ zone, messages: open.filter((m) => zoneOfMessage(m) === zone) }))
    .filter((region) => new Set(region.messages.map((m) => m.from)).size > 1);
}

export function openStories(file: MessagesFile, stamps: number): Stamp[] {
  return file.stamps.filter((s) => s.stamps <= stamps);
}

/** Stamps to go to the next story, or null when all are open. */
export function stampsToNext(file: MessagesFile, stamps: number): number | null {
  const next = file.stamps.find((s) => s.stamps > stamps);
  return next ? next.stamps - stamps : null;
}

export function homeOf(file: MessagesFile, who: string): string | null {
  return file.homes.find((h) => h.who === who)?.scene ?? null;
}
