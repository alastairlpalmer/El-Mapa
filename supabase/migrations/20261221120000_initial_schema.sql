-- =============================================================================
-- El Mapa del Tiempo: initial schema (Phase 0)
-- =============================================================================
-- Player data only. Content (words, quests, letters) stays in files in Git.
-- Rows refer to content by its text id, for example 'z1.la-mesa'. There are
-- no foreign keys to content, because content is not in the database.
--
-- Security model
--   * Row Level Security (RLS) is ON for every table.
--   * A logged-in player ('authenticated' role) can touch only their own rows.
--   * The 'anon' role (not logged in) has no access at all.
--   * Privileges are granted explicitly below. Nothing relies on Supabase's
--     default "auto expose new tables" behaviour.
--
-- Sync model ("the row with the newer updated_at wins")
--   * The game is local-first. The CLIENT sets updated_at when the change
--     happens on the device. The server does NOT overwrite it with now():
--     an offline device can sync hours later, and its change must be dated by
--     when it happened, not by when it arrived.
--   * The trigger sync_keep_newest_row() enforces the rule inside the database:
--     an UPDATE (or upsert) whose updated_at is not newer than the stored row
--     is ignored, and the stored row is kept.
--   * One safety net: an updated_at more than 5 minutes in the future is
--     clamped to the server time. A device with a wrong clock can therefore
--     never "lock" a row for the other devices.
-- =============================================================================


-- -----------------------------------------------------------------------------
-- Functions
-- -----------------------------------------------------------------------------

create function public.sync_keep_newest_row()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  -- A wrong device clock must not write a timestamp from the future.
  if new.updated_at > now() + interval '5 minutes' then
    new.updated_at := now();
  end if;

  -- Last write wins, by updated_at. A stale or repeated write keeps the old
  -- row. Returning OLD (not NULL) means "upsert ... returning *" still gives
  -- the client the winning row, so the client can repair its local copy.
  if tg_op = 'UPDATE' and new.updated_at <= old.updated_at then
    return old;
  end if;

  return new;
end;
$$;

comment on function public.sync_keep_newest_row() is
  'BEFORE INSERT OR UPDATE trigger for synced tables. Keeps the stored row when the incoming updated_at is not newer (last write wins). Clamps updated_at values that are more than 5 minutes in the future.';

revoke all on function public.sync_keep_newest_row() from public, anon, authenticated;


-- -----------------------------------------------------------------------------
-- profiles: the player and their settings (one row per login user)
-- -----------------------------------------------------------------------------

create table public.profiles (
  id           uuid primary key references auth.users (id) on delete cascade,
  player_name  text,
  address_form text,
  settings     jsonb not null default '{}'::jsonb,
  created_at   timestamptz not null default now(),
  -- 'epoch' = "never saved by a client". The first real save always wins,
  -- even from a device whose clock is behind the server.
  updated_at   timestamptz not null default 'epoch',

  constraint profiles_player_name_length
    check (player_name is null or char_length(btrim(player_name)) between 1 and 40),
  constraint profiles_address_form_valid
    check (address_form is null or address_form in ('m', 'f')),
  constraint profiles_settings_is_object
    check (jsonb_typeof(settings) = 'object')
);

comment on table public.profiles is
  'One row per player. Created automatically when a login user is created. Holds the player name, the form of address and the settings.';
comment on column public.profiles.id is 'Same value as auth.users.id.';
comment on column public.profiles.player_name is 'Name the characters use for the player. NULL until the player has chosen it.';
comment on column public.profiles.address_form is
  'm or f: grammatical form used to address the player (querido / querida). NULL until chosen. LearnerState.settings.gender.';
comment on column public.profiles.settings is
  'Other settings as a JSON object (newWordsPerDay, englishHints, audioRate, text size ...). Shape is owned by the client.';
comment on column public.profiles.created_at is 'When the row was created (server time).';
comment on column public.profiles.updated_at is
  'Set by the CLIENT at the moment of the change. Used for last-write-wins sync. epoch = never saved by a client.';

create trigger profiles_keep_newest_row
  before insert or update on public.profiles
  for each row execute function public.sync_keep_newest_row();


-- Create the profile row when a login user is created.
create function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id)
  values (new.id)
  on conflict (id) do nothing;
  return new;
end;
$$;

comment on function public.handle_new_user() is
  'AFTER INSERT trigger on auth.users. Creates the empty profiles row for a new login user.';

revoke all on function public.handle_new_user() from public, anon, authenticated;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();


-- -----------------------------------------------------------------------------
-- word_progress: one row per player and word (spaced repetition state)
-- -----------------------------------------------------------------------------

create table public.word_progress (
  user_id    uuid not null references auth.users (id) on delete cascade,
  word_id    text not null,
  fsrs_state jsonb not null,
  due_at     timestamptz not null,
  stability  double precision not null default 0,
  lookups    integer not null default 0,
  updated_at timestamptz not null,

  constraint word_progress_pkey primary key (user_id, word_id),
  constraint word_progress_word_id_length check (char_length(word_id) between 1 and 120),
  constraint word_progress_fsrs_state_is_object check (jsonb_typeof(fsrs_state) = 'object'),
  constraint word_progress_stability_not_negative check (stability >= 0),
  constraint word_progress_lookups_not_negative check (lookups >= 0)
);

comment on table public.word_progress is
  'One row per player and word. Controls reviews and the fading of objects. Synced with last-write-wins on updated_at.';
comment on column public.word_progress.user_id is 'Owner. auth.users.id.';
comment on column public.word_progress.word_id is 'Content id of the word, for example z1.la-mesa. Not a foreign key: content is in files.';
comment on column public.word_progress.fsrs_state is 'The full ts-fsrs card as JSON. Source of truth for the scheduler.';
comment on column public.word_progress.due_at is 'When the word is due for review. Copy of the due date in fsrs_state, for fast queries.';
comment on column public.word_progress.stability is 'FSRS stability in days. Copy of the value in fsrs_state, for fading and stats.';
comment on column public.word_progress.lookups is 'How many times the player looked up this word.';
comment on column public.word_progress.updated_at is 'Set by the CLIENT at the moment of the change. Used for last-write-wins sync.';

-- "Which words are due now?" for one player.
create index word_progress_user_due_idx on public.word_progress (user_id, due_at);

create trigger word_progress_keep_newest_row
  before insert or update on public.word_progress
  for each row execute function public.sync_keep_newest_row();


-- -----------------------------------------------------------------------------
-- review_log: every answer (append-only)
-- -----------------------------------------------------------------------------

create table public.review_log (
  -- The client creates the id. A repeated sync of the same answer then hits
  -- the primary key and cannot create a duplicate.
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users (id) on delete cascade,
  word_id     text not null,
  task_type   text not null,
  rating      smallint not null,
  correct     boolean not null,
  reviewed_at timestamptz not null default now(),

  constraint review_log_word_id_length check (char_length(word_id) between 1 and 120),
  -- Task types are defined in content/code (name_object, listen_choose ...).
  -- Only the format is checked, so a new task type needs no migration.
  constraint review_log_task_type_format check (task_type ~ '^[a-z][a-z0-9_]{0,39}$'),
  -- FSRS rating: 1 Again, 2 Hard, 3 Good, 4 Easy.
  constraint review_log_rating_range check (rating between 1 and 4)
);

comment on table public.review_log is
  'Every answer the player gives. Append-only: rows are added, never changed or deleted by the client, so they never conflict in sync. Used for stats and later FSRS tuning.';
comment on column public.review_log.id is 'Created by the client (uuid), so a repeated upload cannot create a duplicate.';
comment on column public.review_log.user_id is 'Owner. auth.users.id.';
comment on column public.review_log.word_id is 'Content id of the word, for example z1.la-mesa.';
comment on column public.review_log.task_type is 'TaskType of the task that asked for the word, for example listen_choose.';
comment on column public.review_log.rating is 'FSRS rating: 1 Again, 2 Hard, 3 Good, 4 Easy.';
comment on column public.review_log.correct is 'True when the answer was accepted as correct.';
comment on column public.review_log.reviewed_at is 'When the player answered (client time).';

-- Stats and history for one player, newest first.
create index review_log_user_reviewed_idx on public.review_log (user_id, reviewed_at desc);
-- History of one word for one player (FSRS tuning later).
create index review_log_user_word_idx on public.review_log (user_id, word_id, reviewed_at);


-- -----------------------------------------------------------------------------
-- quest_progress: one row per player and quest
-- -----------------------------------------------------------------------------

create table public.quest_progress (
  user_id       uuid not null references auth.users (id) on delete cascade,
  quest_id      text not null,
  status        text not null default 'in_progress',
  best_accuracy real,
  completed_at  timestamptz,
  updated_at    timestamptz not null,

  constraint quest_progress_pkey primary key (user_id, quest_id),
  constraint quest_progress_quest_id_length check (char_length(quest_id) between 1 and 120),
  constraint quest_progress_status_valid check (status in ('available', 'in_progress', 'completed')),
  constraint quest_progress_best_accuracy_range check (best_accuracy is null or best_accuracy between 0 and 1),
  constraint quest_progress_completed_has_date check (status <> 'completed' or completed_at is not null)
);

comment on table public.quest_progress is
  'One row per player and quest. Drives quest and zone unlocks. Synced with last-write-wins on updated_at.';
comment on column public.quest_progress.user_id is 'Owner. auth.users.id.';
comment on column public.quest_progress.quest_id is 'Content id of the quest, for example z1.q1-plaza.';
comment on column public.quest_progress.status is 'available, in_progress or completed. A quest with no row is locked or not started.';
comment on column public.quest_progress.best_accuracy is 'Best share of correct answers so far, from 0 to 1. NULL before the first full run.';
comment on column public.quest_progress.completed_at is 'When the quest was first completed. Required when status is completed.';
comment on column public.quest_progress.updated_at is 'Set by the CLIENT at the moment of the change. Used for last-write-wins sync.';

create trigger quest_progress_keep_newest_row
  before insert or update on public.quest_progress
  for each row execute function public.sync_keep_newest_row();


-- -----------------------------------------------------------------------------
-- collectibles: rewards the player has unlocked
-- -----------------------------------------------------------------------------

create table public.collectibles (
  user_id     uuid not null references auth.users (id) on delete cascade,
  kind        text not null,
  item_id     text not null,
  unlocked_at timestamptz not null default now(),

  constraint collectibles_pkey primary key (user_id, kind, item_id),
  constraint collectibles_kind_valid check (kind in ('map_piece', 'postcard', 'tool_card', 'room')),
  constraint collectibles_item_id_length check (char_length(item_id) between 1 and 120)
);

comment on table public.collectibles is
  'Rewards the player has unlocked: map pieces, postcards, tool cards and rooms. A row exists = the item is unlocked.';
comment on column public.collectibles.user_id is 'Owner. auth.users.id.';
comment on column public.collectibles.kind is 'map_piece, postcard, tool_card or room.';
comment on column public.collectibles.item_id is 'Content id of the item (regionId, postcardId, grammarId or roomId).';
comment on column public.collectibles.unlocked_at is 'When the player unlocked the item.';


-- -----------------------------------------------------------------------------
-- sessions: one row per play session
-- -----------------------------------------------------------------------------

create table public.sessions (
  id             uuid primary key default gen_random_uuid(),
  user_id        uuid not null references auth.users (id) on delete cascade,
  started_at     timestamptz not null default now(),
  ended_at       timestamptz,
  new_words      integer not null default 0,
  reviewed_words integer not null default 0,
  accuracy       real,

  constraint sessions_ended_after_started check (ended_at is null or ended_at >= started_at),
  constraint sessions_new_words_not_negative check (new_words >= 0),
  constraint sessions_reviewed_words_not_negative check (reviewed_words >= 0),
  constraint sessions_accuracy_range check (accuracy is null or accuracy between 0 and 1)
);

comment on table public.sessions is
  'One row per play session. Used for the session summary and for "days played".';
comment on column public.sessions.id is 'Created by the client (uuid), so a repeated upload updates the same session.';
comment on column public.sessions.user_id is 'Owner. auth.users.id.';
comment on column public.sessions.started_at is 'When the session started.';
comment on column public.sessions.ended_at is 'When the session ended. NULL while the session is open.';
comment on column public.sessions.new_words is 'Number of new words met in the session.';
comment on column public.sessions.reviewed_words is 'Number of words reviewed in the session.';
comment on column public.sessions.accuracy is 'Share of correct answers in the session, from 0 to 1.';

-- Session history and days played for one player, newest first.
create index sessions_user_started_idx on public.sessions (user_id, started_at desc);


-- -----------------------------------------------------------------------------
-- journal_entries: free writing (AI feedback from Phase 4)
-- -----------------------------------------------------------------------------

create table public.journal_entries (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references auth.users (id) on delete cascade,
  text       text not null,
  feedback   jsonb,
  created_at timestamptz not null default now(),

  constraint journal_entries_text_length check (char_length(text) between 1 and 5000)
);

comment on table public.journal_entries is
  'Free writing by the player in the journal (El Diario). Feedback is added from Phase 4.';
comment on column public.journal_entries.id is 'Created by the client (uuid), so a repeated upload cannot create a duplicate.';
comment on column public.journal_entries.user_id is 'Owner. auth.users.id.';
comment on column public.journal_entries.text is 'What the player wrote, in Spanish.';
comment on column public.journal_entries.feedback is 'AI feedback as JSON (Phase 4). NULL until feedback exists.';
comment on column public.journal_entries.created_at is 'When the player wrote the entry.';

-- The journal of one player, newest first.
create index journal_entries_user_created_idx on public.journal_entries (user_id, created_at desc);


-- -----------------------------------------------------------------------------
-- Row Level Security
-- -----------------------------------------------------------------------------
-- (select auth.uid()) is evaluated once per statement, not once per row.

alter table public.profiles        enable row level security;
alter table public.word_progress   enable row level security;
alter table public.review_log      enable row level security;
alter table public.quest_progress  enable row level security;
alter table public.collectibles    enable row level security;
alter table public.sessions        enable row level security;
alter table public.journal_entries enable row level security;

-- profiles: read, add and change your own row. No delete: the row goes away
-- with the login user (on delete cascade).
create policy "profiles: select own" on public.profiles
  for select to authenticated using (id = (select auth.uid()));
create policy "profiles: insert own" on public.profiles
  for insert to authenticated with check (id = (select auth.uid()));
create policy "profiles: update own" on public.profiles
  for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

-- word_progress
create policy "word_progress: select own" on public.word_progress
  for select to authenticated using (user_id = (select auth.uid()));
create policy "word_progress: insert own" on public.word_progress
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy "word_progress: update own" on public.word_progress
  for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "word_progress: delete own" on public.word_progress
  for delete to authenticated using (user_id = (select auth.uid()));

-- review_log: append-only. Select and insert only. No update or delete policy.
create policy "review_log: select own" on public.review_log
  for select to authenticated using (user_id = (select auth.uid()));
create policy "review_log: insert own" on public.review_log
  for insert to authenticated with check (user_id = (select auth.uid()));

-- quest_progress
create policy "quest_progress: select own" on public.quest_progress
  for select to authenticated using (user_id = (select auth.uid()));
create policy "quest_progress: insert own" on public.quest_progress
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy "quest_progress: update own" on public.quest_progress
  for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "quest_progress: delete own" on public.quest_progress
  for delete to authenticated using (user_id = (select auth.uid()));

-- collectibles
create policy "collectibles: select own" on public.collectibles
  for select to authenticated using (user_id = (select auth.uid()));
create policy "collectibles: insert own" on public.collectibles
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy "collectibles: update own" on public.collectibles
  for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "collectibles: delete own" on public.collectibles
  for delete to authenticated using (user_id = (select auth.uid()));

-- sessions
create policy "sessions: select own" on public.sessions
  for select to authenticated using (user_id = (select auth.uid()));
create policy "sessions: insert own" on public.sessions
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy "sessions: update own" on public.sessions
  for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "sessions: delete own" on public.sessions
  for delete to authenticated using (user_id = (select auth.uid()));

-- journal_entries
create policy "journal_entries: select own" on public.journal_entries
  for select to authenticated using (user_id = (select auth.uid()));
create policy "journal_entries: insert own" on public.journal_entries
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy "journal_entries: update own" on public.journal_entries
  for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "journal_entries: delete own" on public.journal_entries
  for delete to authenticated using (user_id = (select auth.uid()));


-- -----------------------------------------------------------------------------
-- Privileges
-- -----------------------------------------------------------------------------
-- Explicit, so the result is the same whatever the project's default grants are.
-- RLS above still limits every statement to the player's own rows.

revoke all on table
  public.profiles, public.word_progress, public.review_log, public.quest_progress,
  public.collectibles, public.sessions, public.journal_entries
from public, anon, authenticated;

grant select, insert, update on table public.profiles to authenticated;
grant select, insert, update, delete on table
  public.word_progress, public.quest_progress, public.collectibles,
  public.sessions, public.journal_entries
to authenticated;
-- Append-only: not even the privilege to update or delete.
grant select, insert on table public.review_log to authenticated;

-- Server code with the secret key (Edge Functions, Phase 4). Never the browser.
grant all on table
  public.profiles, public.word_progress, public.review_log, public.quest_progress,
  public.collectibles, public.sessions, public.journal_entries
to service_role;
