import type { WorkshopFile } from '@/content';
import { getContent } from '@/content';
import type { QuestProgress } from '@/engine/contracts';

export function workshopFile(): WorkshopFile | null {
  return getContent().bundle.workshop?.data ?? null;
}

export function isWorkshopOpen(file: WorkshopFile, progress: readonly QuestProgress[]): boolean {
  return progress.some((q) => q.questId === file.after && q.status === 'completed');
}
