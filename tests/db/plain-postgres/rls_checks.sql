-- RLS and sync checks that run on a plain Postgres (see auth_stub.sql).
-- The same rules are tested through the real API in tests/db/rls.test.ts.
-- Every check raises an exception on failure; the script ends with "ALL CHECKS PASSED".
\set ON_ERROR_STOP 1
\set QUIET 1

drop schema if exists rls_test cascade;
create schema rls_test;
grant usage on schema rls_test to anon, authenticated;

create or replace function rls_test.act_as(p_role text, p_user uuid) returns void
language plpgsql as $$
begin
  perform set_config('request.jwt.claims',
    case when p_user is null then '' else json_build_object('sub', p_user)::text end, false);
  execute format('set role %I', p_role);
end $$;

create or replace function rls_test.expect(p_ok boolean, p_what text) returns void
language plpgsql as $$
begin
  if p_ok is not true then raise exception 'CHECK FAILED: %', p_what; end if;
  raise notice 'ok: %', p_what;
end $$;

-- Runs a statement that must be refused (privilege, RLS or constraint error).
create or replace function rls_test.expect_error(p_sql text, p_what text) returns void
language plpgsql as $$
begin
  begin
    execute p_sql;
  exception when others then
    raise notice 'ok: % (refused: %)', p_what, sqlerrm;
    return;
  end;
  raise exception 'CHECK FAILED: % (statement was allowed)', p_what;
end $$;

-- Runs a statement and returns how many rows it changed.
create or replace function rls_test.affected(p_sql text) returns bigint
language plpgsql as $$
declare n bigint;
begin
  execute p_sql;
  get diagnostics n = row_count;
  return n;
end $$;


-- ---------------------------------------------------------------- set-up
reset role;
insert into auth.users (id, email) values
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'a@example.test'),
  ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', 'b@example.test');

select rls_test.expect((select count(*) = 2 from public.profiles),
  'trigger created a profiles row for each new auth user');
select rls_test.expect((select bool_and(relrowsecurity) and count(*) = 7 from pg_class
  where relnamespace = 'public'::regnamespace and relkind = 'r'),
  'RLS is enabled on all 7 tables');

-- User A writes one row in every table.
select rls_test.act_as('authenticated', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa');
insert into public.profiles (id, player_name, address_form, updated_at)
  values ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'Ana', 'f', '2026-01-01T10:00:00Z')
  on conflict (id) do update set player_name = excluded.player_name,
    address_form = excluded.address_form, updated_at = excluded.updated_at;
select rls_test.expect((select player_name = 'Ana' from public.profiles),
  'first profile save wins over the auto-created row (updated_at = epoch)');
insert into public.word_progress (user_id, word_id, fsrs_state, due_at, updated_at)
  values ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'z1.la-mesa', '{"reps":2}', '2026-01-02T10:00:00Z', '2026-01-01T10:00:00Z');
insert into public.review_log (id, user_id, word_id, task_type, rating, correct)
  values ('11111111-1111-4111-8111-111111111111', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'z1.la-mesa', 'name_object', 3, true);
insert into public.quest_progress (user_id, quest_id, status, updated_at)
  values ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'z1.p-llegada', 'in_progress', '2026-01-01T10:00:00Z');
insert into public.collectibles (user_id, kind, item_id)
  values ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'postcard', 'z1.postal-1');
insert into public.sessions (id, user_id) values ('22222222-2222-4222-8222-222222222222', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa');
insert into public.journal_entries (id, user_id, text)
  values ('33333333-3333-4333-8333-333333333333', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'Hola. Me llamo Ana.');

-- ---------------------------------------------------------------- (a) user B
select rls_test.act_as('authenticated', 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb');
select rls_test.expect((select count(*) = 1 from public.profiles), 'B sees only their own profile');
select rls_test.expect((select count(*) = 0 from public.word_progress), 'B cannot read A''s word_progress');
select rls_test.expect((select count(*) = 0 from public.review_log), 'B cannot read A''s review_log');
select rls_test.expect((select count(*) = 0 from public.quest_progress), 'B cannot read A''s quest_progress');
select rls_test.expect((select count(*) = 0 from public.collectibles), 'B cannot read A''s collectibles');
select rls_test.expect((select count(*) = 0 from public.sessions), 'B cannot read A''s sessions');
select rls_test.expect((select count(*) = 0 from public.journal_entries), 'B cannot read A''s journal_entries');

select rls_test.expect(rls_test.affected($$update public.profiles set player_name = 'hacked', updated_at = now() where id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'$$) = 0, 'B cannot update A''s profile');
select rls_test.expect(rls_test.affected($$update public.word_progress set lookups = 99, updated_at = now()$$) = 0, 'B cannot update A''s word_progress');
select rls_test.expect(rls_test.affected($$update public.quest_progress set status = 'completed', completed_at = now(), updated_at = now()$$) = 0, 'B cannot update A''s quest_progress');
select rls_test.expect(rls_test.affected($$update public.collectibles set unlocked_at = now()$$) = 0, 'B cannot update A''s collectibles');
select rls_test.expect(rls_test.affected($$update public.sessions set new_words = 99$$) = 0, 'B cannot update A''s sessions');
select rls_test.expect(rls_test.affected($$update public.journal_entries set text = 'hacked'$$) = 0, 'B cannot update A''s journal_entries');

select rls_test.expect(rls_test.affected($$delete from public.word_progress$$) = 0, 'B cannot delete A''s word_progress');
select rls_test.expect(rls_test.affected($$delete from public.quest_progress$$) = 0, 'B cannot delete A''s quest_progress');
select rls_test.expect(rls_test.affected($$delete from public.collectibles$$) = 0, 'B cannot delete A''s collectibles');
select rls_test.expect(rls_test.affected($$delete from public.sessions$$) = 0, 'B cannot delete A''s sessions');
select rls_test.expect(rls_test.affected($$delete from public.journal_entries$$) = 0, 'B cannot delete A''s journal_entries');
select rls_test.expect_error($$delete from public.profiles$$, 'nobody can delete a profile through the API role');

select rls_test.expect_error($$insert into public.word_progress (user_id, word_id, fsrs_state, due_at, updated_at) values ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'z1.x', '{}', now(), now())$$, 'B cannot insert word_progress for A');
select rls_test.expect_error($$insert into public.word_progress (user_id, word_id, fsrs_state, due_at, updated_at) values ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'z1.la-mesa', '{}', now(), now()) on conflict (user_id, word_id) do update set lookups = 99, updated_at = excluded.updated_at$$, 'B cannot upsert over A''s word_progress');
select rls_test.expect_error($$insert into public.review_log (user_id, word_id, task_type, rating, correct) values ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'z1.x', 'name_object', 3, true)$$, 'B cannot insert review_log for A');
select rls_test.expect_error($$insert into public.quest_progress (user_id, quest_id, updated_at) values ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'z1.x', now())$$, 'B cannot insert quest_progress for A');
select rls_test.expect_error($$insert into public.collectibles (user_id, kind, item_id) values ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'room', 'x')$$, 'B cannot insert collectibles for A');
select rls_test.expect_error($$insert into public.sessions (user_id) values ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa')$$, 'B cannot insert sessions for A');
select rls_test.expect_error($$insert into public.journal_entries (user_id, text) values ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'x')$$, 'B cannot insert journal_entries for A');

-- B cannot give one of their own rows to A either.
insert into public.sessions (id, user_id) values ('44444444-4444-4444-8444-444444444444', 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb');
select rls_test.expect_error($$update public.sessions set user_id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'$$, 'B cannot move a row to A');

-- ---------------------------------------------------------------- (b) anonymous
select rls_test.act_as('anon', null);
select rls_test.expect_error($$select 1 from public.profiles$$, 'anon cannot read profiles');
select rls_test.expect_error($$select 1 from public.word_progress$$, 'anon cannot read word_progress');
select rls_test.expect_error($$select 1 from public.review_log$$, 'anon cannot read review_log');
select rls_test.expect_error($$select 1 from public.quest_progress$$, 'anon cannot read quest_progress');
select rls_test.expect_error($$select 1 from public.collectibles$$, 'anon cannot read collectibles');
select rls_test.expect_error($$select 1 from public.sessions$$, 'anon cannot read sessions');
select rls_test.expect_error($$select 1 from public.journal_entries$$, 'anon cannot read journal_entries');
select rls_test.expect_error($$insert into public.sessions (user_id) values ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa')$$, 'anon cannot insert');

-- A logged-in role without a user id (should never happen) sees nothing.
select rls_test.act_as('authenticated', null);
select rls_test.expect((select count(*) = 0 from public.word_progress), 'authenticated without a user id sees no rows');

-- ---------------------------------------------------------------- (c) review_log is append-only
select rls_test.act_as('authenticated', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa');
select rls_test.expect((select count(*) = 1 from public.review_log), 'A reads their own review_log');
select rls_test.expect_error($$update public.review_log set rating = 1$$, 'A cannot update review_log');
select rls_test.expect_error($$delete from public.review_log$$, 'A cannot delete review_log');
select rls_test.expect_error($$insert into public.review_log (id, user_id, word_id, task_type, rating, correct) values ('11111111-1111-4111-8111-111111111111', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'z1.la-mesa', 'name_object', 3, true)$$, 'the same review id cannot be inserted twice');
insert into public.review_log (id, user_id, word_id, task_type, rating, correct)
  values ('11111111-1111-4111-8111-111111111111', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'z1.la-mesa', 'name_object', 1, false)
  on conflict (id) do nothing;
select rls_test.expect((select count(*) = 1 and bool_and(rating = 3) from public.review_log),
  'a repeated upload with "on conflict do nothing" is a harmless no-op');

-- ---------------------------------------------------------------- (d) newest updated_at wins
-- Stored row: lookups 0, updated_at 2026-01-01 10:00.
insert into public.word_progress (user_id, word_id, fsrs_state, due_at, lookups, updated_at)
  values ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'z1.la-mesa', '{"reps":3}', '2026-01-05T10:00:00Z', 5, '2026-01-01T12:00:00Z')
  on conflict (user_id, word_id) do update set fsrs_state = excluded.fsrs_state, due_at = excluded.due_at,
    lookups = excluded.lookups, updated_at = excluded.updated_at;
select rls_test.expect((select lookups = 5 and updated_at = '2026-01-01T12:00:00Z' from public.word_progress),
  'a newer upsert overwrites the row');

insert into public.word_progress (user_id, word_id, fsrs_state, due_at, lookups, updated_at)
  values ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'z1.la-mesa', '{"reps":1}', '2026-01-01T10:00:00Z', 1, '2026-01-01T11:00:00Z')
  on conflict (user_id, word_id) do update set fsrs_state = excluded.fsrs_state, due_at = excluded.due_at,
    lookups = excluded.lookups, updated_at = excluded.updated_at;
select rls_test.expect((select lookups = 5 and fsrs_state = '{"reps":3}' and updated_at = '2026-01-01T12:00:00Z' from public.word_progress),
  'a stale upsert does not overwrite the newer row (word_progress)');

update public.word_progress set lookups = 7, updated_at = '2026-01-01T12:00:00Z';
select rls_test.expect((select lookups = 5 from public.word_progress),
  'a write with the SAME updated_at is ignored (repeated upload)');

update public.quest_progress set status = 'completed', completed_at = '2026-01-01T13:00:00Z', best_accuracy = 0.9, updated_at = '2026-01-01T13:00:00Z';
update public.quest_progress set status = 'in_progress', updated_at = '2026-01-01T12:30:00Z';
select rls_test.expect((select status = 'completed' from public.quest_progress),
  'a stale update does not overwrite the newer row (quest_progress)');

update public.profiles set player_name = 'Old name', updated_at = '2025-12-31T00:00:00Z';
select rls_test.expect((select player_name = 'Ana' from public.profiles),
  'a stale update does not overwrite the newer row (profiles)');

-- A timestamp from the future is clamped to the server time.
update public.word_progress set lookups = 6, updated_at = now() + interval '10 years';
select rls_test.expect((select lookups = 6 and updated_at <= now() from public.word_progress),
  'updated_at from the future is clamped to now()');
insert into public.quest_progress (user_id, quest_id, updated_at)
  values ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'z1.q1-plaza', now() + interval '10 years');
select rls_test.expect((select updated_at <= now() from public.quest_progress where quest_id = 'z1.q1-plaza'),
  'updated_at from the future is clamped on insert too');

-- ---------------------------------------------------------------- constraints
select rls_test.expect_error($$insert into public.collectibles (user_id, kind, item_id) values ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'trophy', 'x')$$, 'collectibles.kind is checked');
select rls_test.expect_error($$insert into public.quest_progress (user_id, quest_id, status, updated_at) values ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'z1.x', 'done', now())$$, 'quest_progress.status is checked');
select rls_test.expect_error($$insert into public.quest_progress (user_id, quest_id, status, updated_at) values ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'z1.x', 'completed', now())$$, 'a completed quest needs completed_at');
select rls_test.expect_error($$update public.profiles set address_form = 'x', updated_at = now()$$, 'profiles.address_form is checked');
select rls_test.expect_error($$insert into public.review_log (user_id, word_id, task_type, rating, correct) values ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'z1.x', 'name_object', 5, true)$$, 'review_log.rating is checked');
select rls_test.expect_error($$insert into public.sessions (user_id, accuracy) values ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 1.5)$$, 'sessions.accuracy is checked');

-- ---------------------------------------------------------------- cascade
reset role;
delete from auth.users where id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
select rls_test.expect((select
  (select count(*) from public.profiles where id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa')
  + (select count(*) from public.word_progress) + (select count(*) from public.review_log)
  + (select count(*) from public.quest_progress) + (select count(*) from public.collectibles)
  + (select count(*) from public.sessions where user_id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa')
  + (select count(*) from public.journal_entries) = 0),
  'deleting the login user deletes all their rows');
delete from auth.users;
drop schema rls_test cascade;

\echo ALL CHECKS PASSED
