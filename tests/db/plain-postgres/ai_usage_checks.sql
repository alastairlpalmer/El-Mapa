-- Checks for the daily AI call limit (Phase 4), on a plain Postgres.
-- Run after auth_stub.sql and all migrations. Ends with "ALL AI CHECKS PASSED".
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

-- Player A uses 3 of a limit of 3.
select pg_temp.act_as('authenticated', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa');
do $$ begin
  if public.claim_ai_call(3) <> 2 then raise exception 'CHECK FAILED: first call leaves 2'; end if;
  if public.claim_ai_call(3) <> 1 then raise exception 'CHECK FAILED: second call leaves 1'; end if;
  if public.claim_ai_call(3) <> 0 then raise exception 'CHECK FAILED: third call leaves 0'; end if;
  if public.claim_ai_call(3) <> -1 then raise exception 'CHECK FAILED: fourth call is refused'; end if;
  if (select calls from public.ai_usage) <> 3 then raise exception 'CHECK FAILED: count stops at the limit'; end if;
  raise notice 'ok: the limit stops calls';
end $$;

-- A cannot change the count directly.
do $$ begin
  begin
    update public.ai_usage set calls = 0;
    if (select calls from public.ai_usage) = 0 then raise exception 'CHECK FAILED: update allowed'; end if;
  exception when insufficient_privilege then null;
  end;
  begin
    delete from public.ai_usage;
    if (select count(*) from public.ai_usage) = 0 then raise exception 'CHECK FAILED: delete allowed'; end if;
  exception when insufficient_privilege then null;
  end;
  raise notice 'ok: the player cannot reset the count';
end $$;

-- B has their own count and cannot see A's row.
select pg_temp.act_as('authenticated', 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb');
do $$ begin
  if (select count(*) from public.ai_usage) <> 0 then raise exception 'CHECK FAILED: B sees A'; end if;
  if public.claim_ai_call(3) <> 2 then raise exception 'CHECK FAILED: B has a separate count'; end if;
  if public.claim_ai_call(100000) <> 198 then raise exception 'CHECK FAILED: limit is clamped to 200'; end if;
  raise notice 'ok: each player has a separate count';
end $$;

-- Anonymous callers cannot use the function.
select pg_temp.act_as('anon', null);
do $$ begin
  begin
    perform public.claim_ai_call(3);
    raise exception 'CHECK FAILED: anon may call claim_ai_call';
  exception when insufficient_privilege then raise notice 'ok: anon is refused';
  end;
end $$;

reset role;
delete from auth.users;
\echo ALL AI CHECKS PASSED
