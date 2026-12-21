# Saving and sync

The game saves on the device first. Then it copies the changes to the player's account. Play never waits for the network.

## How saving works

1. The game writes each change to IndexedDB (the database in the browser).
2. The same write adds one entry to the **outbox**. Both are saved together, or neither.
3. The sync service sends the outbox to Supabase. This is a **push**.
4. When the server has accepted an entry, the entry is removed from the outbox.

A newer change to the same row replaces the entry that still waits. Answers (`review_log`) are never replaced.

## How sync works

| Step      | What happens                                                                              |
| --------- | ----------------------------------------------------------------------------------------- |
| Push      | Sends the outbox in order, one request for each table (500 rows at most).                 |
| Pull      | Downloads all rows of the player (1000 rows per request) and merges them into the device. |
| Full sync | Pull, then push.                                                                          |

| When                                            | What runs                                     |
| ----------------------------------------------- | --------------------------------------------- |
| The app starts, and the player is signed in     | Full sync                                     |
| The player signs in                             | Full sync (the app calls `syncNow()`)         |
| After each write (about 1.5 seconds later)      | Push                                          |
| The device comes back online                    | Full sync                                     |
| The tab becomes visible after 5 minutes or more | Full sync                                     |
| A sync failed                                   | New try after 2 s, 4 s, 8 s … up to 5 minutes |

## Conflict rules

A conflict is: the device and the server have different copies of one row.

| Table            | Rule                                                                                                                                                     |
| ---------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `profiles`       | The row with the newer `updated_at` wins. Same time: the server row wins.                                                                                |
| `word_progress`  | The row with the newer `updated_at` wins. Same time: the server row wins.                                                                                |
| `quest_progress` | The newer row wins. But `completed` is never replaced by `in_progress` or `available`. The best `bestAccuracy` is kept. The first `completedAt` is kept. |
| `collectibles`   | Both sides are kept (union). For one item, the earliest `unlocked_at` is kept.                                                                           |
| `review_log`     | Rows are only added. The same id is the same answer. A second upload of an answer does nothing.                                                          |
| `sessions`       | Both sides are kept (union by id). For one id: the ended session wins, then the one with more words.                                                     |

Notes:

- The device sets `updated_at` at the moment of the change. The server does not change it.
- The server also applies "newer wins" (a database trigger). If the server has a newer row, it sends that row back. The device then saves the server row.
- When a quest rule changes the result, the merged row gets a time 1 ms after the newer row. So the server accepts it.
- A time more than 5 minutes in the future is set to the server time. The device then takes the server time.
- Two devices that merge the same rows get the same result. So all devices end in the same state.

## Guest first, then sign-in

1. A guest plays. The data is on the device only. The outbox fills but nothing is sent.
2. The guest signs in. The guest data now belongs to this account.
3. The game downloads the account and merges it with the rules above. No question for the player.
4. Rows that only the device has are sent to the account.

## Another player signs in on the same device

The game never mixes the data of two accounts.

1. The data of the first player moves to a backup database on the device. Its name is `el-mapa--backup--<user id>`. Rows that were not synced yet are in the backup too.
2. The second player starts from their account.
3. When the first player signs in again on this device, the backup comes back. Then the rows that waited are sent.

The backup is not sent anywhere. It is lost if the browser data is cleared.

## What the player sees

| Status                  | Meaning                                                             | Text for the player (see `design/ux/flows.md`)                 |
| ----------------------- | ------------------------------------------------------------------- | -------------------------------------------------------------- |
| `local`                 | Not signed in, or Supabase is not set up.                           | "Saved on this device only."                                   |
| `idle`                  | Signed in. `pendingCount` 0: all is in the account.                 | "Saved to your account."                                       |
| `syncing`               | A sync runs now.                                                    | "Saving…" (only after 2 seconds)                               |
| `offline`               | No connection. Changes wait on the device.                          | "Offline. Saved on this device. It will sync later."           |
| `error`                 | The server did not work, or it refused a row. The game tries again. | "Could not sync now. The game will try again."                 |
| `error` + `needsSignIn` | The login is no longer valid.                                       | "Sign in again to sync. Your progress is safe on this device." |

The sync store (`src/store/syncStore.ts`) also has `pendingCount`, `deadLetterCount` and `lastSyncedAt`.

## Rows that the server refuses

1. The server refuses a batch (for example a rule of the database is broken).
2. The game sends the rows of that batch one by one. The good rows arrive.
3. The bad row stays in the outbox. After 3 refusals it is "dead": the game does not send it again.
4. `deadLetterCount` shows how many dead rows there are. The row is still on the device.
5. A new change to the same row replaces the dead entry and is sent as normal.

## The save file

- `exportSave(db)` reads all player data into one JSON object with a `version`.
- `importSave(db, save)` checks the file first. Then it replaces the data on the device and puts every row in the outbox. A bad file changes nothing.
- `migrateSave(raw)` updates an older save step by step (`SAVE_MIGRATIONS` in `src/store/saveMigration.ts`).
- The buttons come in Phase 3.

## Without Supabase

If the two `VITE_SUPABASE_…` variables are missing, the sync service does nothing. The status is `local`. The game works as normal on the device.

## Known limits

| Limit                                                                                       | Effect                                                                                      |
| ------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| Sync was tested with a fake server, not with real Supabase.                                 | Test it by hand with two browsers before the Phase 1 gate.                                  |
| A pull downloads all rows each time.                                                        | Fine for one player. With a very long history the first seconds of a session use more data. |
| "Newer wins" uses the clocks of the devices.                                                | A device with a wrong clock (less than 5 minutes) can win a conflict.                       |
| A whole row wins, not single fields.                                                        | Two devices change different settings while offline: one change is lost.                    |
| A guest's outbox grows until sign-in.                                                       | Small. One entry for each row and each answer.                                              |
| Deleting is not synced.                                                                     | The game never deletes player rows.                                                         |
| Two open tabs sync on their own.                                                            | Safe, because every upload can be repeated. Some requests are sent twice.                   |
| A sign-out does not remove local data.                                                      | The app must do it after a successful sync (`clearLocalData`).                              |
| The journal (`journal_entries`) is not synced yet.                                          | It comes with the journal feature.                                                          |
| If the browser closes in the middle of a change of player, a backup can stay on the device. | No data is lost. The backup is not merged by itself.                                        |
