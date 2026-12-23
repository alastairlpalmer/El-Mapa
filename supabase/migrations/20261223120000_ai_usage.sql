-- =============================================================================
-- Phase 4: daily limit on AI calls (writing feedback)
-- =============================================================================
-- Each call to the ai-feedback Edge Function first calls claim_ai_call().
-- The function counts the calls of the logged-in player for the current day
-- (UTC). When the limit is reached, it returns -1 and the Edge Function does
-- not call the Claude API. This controls cost.
--
-- The player can read their own count. Only claim_ai_call() can change it:
-- there are no insert, update or delete policies.

create table public.ai_usage (
  user_id uuid not null references auth.users (id) on delete cascade,
  day     date not null,
  calls   integer not null default 0,

  primary key (user_id, day),
  constraint ai_usage_calls_not_negative check (calls >= 0)
);

comment on table public.ai_usage is
  'Number of AI calls (writing feedback) for each player and day (UTC). Changed only by claim_ai_call().';

alter table public.ai_usage enable row level security;

-- Explicit, as in the first migration. Read only for the player.
revoke all on table public.ai_usage from public, anon, authenticated;
grant select on table public.ai_usage to authenticated;
grant all on table public.ai_usage to service_role;

create policy "ai_usage: select own" on public.ai_usage
  for select to authenticated using (user_id = (select auth.uid()));

-- Adds one call for the logged-in player, if the limit allows it.
-- Returns the number of calls that are left today, or -1 when the limit is
-- reached. p_limit is clamped to 1..200, so a caller cannot remove the limit.
create function public.claim_ai_call(p_limit integer)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user  uuid := auth.uid();
  v_limit integer := least(greatest(coalesce(p_limit, 50), 1), 200);
  v_calls integer;
begin
  if v_user is null then
    raise exception 'not logged in' using errcode = '42501';
  end if;

  insert into public.ai_usage as u (user_id, day, calls)
  values (v_user, (now() at time zone 'utc')::date, 1)
  on conflict (user_id, day) do update
    set calls = u.calls + 1
    where u.calls < v_limit
  returning u.calls into v_calls;

  if v_calls is null then
    return -1;
  end if;
  return v_limit - v_calls;
end;
$$;

comment on function public.claim_ai_call(integer) is
  'Counts one AI call for auth.uid() today (UTC). Returns calls left, or -1 at the limit.';

revoke all on function public.claim_ai_call(integer) from public, anon;
grant execute on function public.claim_ai_call(integer) to authenticated;
