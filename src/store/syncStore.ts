/**
 * What the game knows about sync, for the mark on the gear and the text in
 * the settings panel. Written by the sync service only.
 */
import { create } from 'zustand';
import { createStore } from 'zustand/vanilla';
import type { StoreApi } from 'zustand/vanilla';
import type { SyncStatus } from '@/engine/contracts';

export interface SyncState {
  /**
   * `local`: not signed in, or Supabase is not set up. Saved on this device only.
   * `idle`: signed in. `pendingCount` 0 means everything is in the account.
   * `syncing`: a sync runs now.
   * `offline`: no connection. Changes wait on this device.
   * `error`: the server could not be used or refused a row. The game tries again.
   */
  status: SyncStatus;
  /** Changes that wait to be sent. */
  pendingCount: number;
  /** Changes that the server refused several times. They stay on this device. */
  deadLetterCount: number;
  /** ISO time of the last sync that sent or received everything. */
  lastSyncedAt: string | null;
  /** The login is no longer valid. The player must sign in again to sync. */
  needsSignIn: boolean;
}

export const INITIAL_SYNC_STATE: SyncState = {
  status: 'local',
  pendingCount: 0,
  deadLetterCount: 0,
  lastSyncedAt: null,
  needsSignIn: false,
};

export type SyncStore = StoreApi<SyncState>;

/** A separate store, for tests. */
export function createSyncStore(): SyncStore {
  return createStore<SyncState>(() => ({ ...INITIAL_SYNC_STATE }));
}

/** The store of the game. Components read it: `useSyncStore((s) => s.status)`. */
export const useSyncStore = create<SyncState>(() => ({ ...INITIAL_SYNC_STATE }));
