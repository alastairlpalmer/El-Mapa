-- =============================================================================
-- Public accounts: delete my account, and size limits
-- =============================================================================
-- 1. delete_my_account(): the logged-in player deletes their own login and all
--    their rows. Every player table refers to auth.users "on delete cascade".
-- 2. Size limits on JSON columns: one account cannot store very large values.
--    `not valid` = the rule applies to new writes only. Old rows are not read
--    or changed, so this cannot fail or lose data.
-- =============================================================================

create function public.delete_my_account()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := auth.uid();
begin
  if v_user is null then
    raise exception 'not logged in' using errcode = '42501';
  end if;
  delete from auth.users where id = v_user;
end;
$$;

comment on function public.delete_my_account() is
  'Deletes the login of auth.uid() and, by cascade, all rows of this player. It takes no argument, so a player can only delete their own account.';

revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;

alter table public.profiles
  add constraint profiles_settings_size
  check (octet_length(settings::text) <= 1048576) not valid;

alter table public.word_progress
  add constraint word_progress_fsrs_state_size
  check (octet_length(fsrs_state::text) <= 8192) not valid;

alter table public.journal_entries
  add constraint journal_entries_feedback_size
  check (feedback is null or octet_length(feedback::text) <= 65536) not valid;
