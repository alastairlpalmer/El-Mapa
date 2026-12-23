-- Checks for delete_my_account() and the size limits, on a plain Postgres.
-- Run after auth_stub.sql and all migrations. Ends with "ALL ACCOUNT CHECKS PASSED".
\set ON_ERROR_STOP 1
\set QUIET 1

insert into auth.users (id, email) values
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'a@test.invalid'),
  ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', 'b@test.invalid');

create or replace function pg_temp.act_as(p_role text, p_user uuid) returns void
language plpgsql as $$
begin
  perform set_config('request.jwt.claims',
    case when p_user is null then '' else json_build_object('sub', p_user)::text end, false);
  execute format('set role %I', p_role);
end $$;

-- Both players have data.
insert into public.word_progress (user_id, word_id, fsrs_state, due_at, updated_at)
  select id, 'z1.la-mesa', '{"reps":2}', now(), now() from auth.users;
insert into public.review_log (user_id, word_id, task_type, rating, correct)
  select id, 'z1.la-mesa', 'name_object', 3, true from auth.users;
insert into public.quest_progress (user_id, quest_id, updated_at)
  select id, 'z1.p-llegada', now() from auth.users;
insert into public.collectibles (user_id, kind, item_id)
  select id, 'postcard', 'z1.postal-1' from auth.users;
insert into public.sessions (user_id) select id from auth.users;
insert into public.journal_entries (user_id, text) select id, 'Hola.' from auth.users;
insert into public.ai_usage (user_id, day, calls) select id, current_date, 1 from auth.users;

-- Not logged in: refused.
select pg_temp.act_as('anon', null);
do $$ begin
  begin
    perform public.delete_my_account();
    raise exception 'CHECK FAILED: anon may delete an account';
  exception when insufficient_privilege then raise notice 'ok: anon is refused';
  end;
end $$;
reset role;
select pg_temp.act_as('authenticated', null);
do $$ begin
  begin
    perform public.delete_my_account();
    raise exception 'CHECK FAILED: a call with no user id is allowed';
  exception when insufficient_privilege then raise notice 'ok: a call with no user id is refused';
  end;
end $$;
reset role;

-- The size limit refuses a very large value.
select pg_temp.act_as('authenticated', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa');
do $$ begin
  begin
    update public.profiles
      set settings = jsonb_build_object('x', repeat('a', 1100000)), updated_at = now();
    raise exception 'CHECK FAILED: very large settings are allowed';
  exception when check_violation then raise notice 'ok: very large settings are refused';
  end;
end $$;

-- Player A deletes the account.
select public.delete_my_account();
reset role;
do $$
declare
  t text;
  n_a integer;
  n_b integer;
begin
  if exists (select from auth.users where id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa') then
    raise exception 'CHECK FAILED: the login of A still exists';
  end if;
  foreach t in array array['profiles', 'word_progress', 'review_log', 'quest_progress',
                           'collectibles', 'sessions', 'journal_entries', 'ai_usage'] loop
    execute format('select count(*) filter (where %1$I = %2$L), count(*) filter (where %1$I = %3$L) from public.%4$I',
      case when t = 'profiles' then 'id' else 'user_id' end,
      'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', t)
      into n_a, n_b;
    if n_a <> 0 then raise exception 'CHECK FAILED: % still has rows of A', t; end if;
    if n_b <> 1 then raise exception 'CHECK FAILED: % lost the row of B', t; end if;
  end loop;
  raise notice 'ok: A is deleted from every table, B is not touched';
end $$;

delete from auth.users;
\echo ALL ACCOUNT CHECKS PASSED
