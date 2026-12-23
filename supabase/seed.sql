-- =============================================================================
-- Test data for LOCAL development only.
-- =============================================================================
-- Runs after the migrations on `npm run db:reset` (local Supabase).
-- It is NOT sent to the hosted project: `supabase db push` ignores this file
-- unless someone adds --include-seed. Never do that.
--
-- Two test players, with no password:
--   ana@example.test    (has played a little)
--   bruno@example.test  (new player, no progress)
-- To log in as one of them: enter the email in the game, then open the local
-- inbox at http://127.0.0.1:54324 and click the magic link.
--
-- If the layout of Supabase's own auth tables changes in a future version,
-- this file prints a warning and skips the test data. It never blocks db:reset.
-- =============================================================================

do $seed$
declare
  ana   constant uuid := '00000000-0000-4000-8000-00000000000a';
  bruno constant uuid := '00000000-0000-4000-8000-00000000000b';
  t0    constant timestamptz := now() - interval '2 days';
begin
  -- Login users. The trigger on auth.users creates their profiles rows.
  insert into auth.users (
    instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
    raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
    confirmation_token, recovery_token, email_change, email_change_token_new
  )
  select
    '00000000-0000-0000-0000-000000000000', u.id, 'authenticated', 'authenticated', u.email,
    extensions.crypt('test-password', extensions.gen_salt('bf')), t0, '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb, t0, t0,
    '', '', '', ''
  from (values (ana, 'ana@example.test'), (bruno, 'bruno@example.test')) as u (id, email);

  insert into auth.identities (
    id, user_id, provider_id, provider, identity_data, last_sign_in_at, created_at, updated_at
  )
  select
    gen_random_uuid(), u.id, u.id::text, 'email',
    jsonb_build_object('sub', u.id::text, 'email', u.email, 'email_verified', true),
    t0, t0, t0
  from (values (ana, 'ana@example.test'), (bruno, 'bruno@example.test')) as u (id, email);

  -- Ana: name chosen, some words, one finished quest.
  update public.profiles
  set player_name = 'Ana', address_form = 'f',
      settings = '{"newWordsPerDay": 8, "englishHints": "onRequest", "audioRate": 1}'::jsonb,
      updated_at = t0
  where id = ana;

  -- Bruno: name chosen, nothing else.
  update public.profiles
  set player_name = 'Bruno', address_form = 'm', updated_at = t0
  where id = bruno;

  insert into public.word_progress (user_id, word_id, fsrs_state, due_at, stability, lookups, updated_at)
  values
    (ana, 'z1.hola',     '{"state": 2, "reps": 3, "lapses": 0}', now() - interval '1 hour', 4.2, 0, t0),
    (ana, 'z1.la-mesa',  '{"state": 2, "reps": 2, "lapses": 0}', now() + interval '2 days', 2.5, 1, t0),
    (ana, 'z1.la-silla', '{"state": 1, "reps": 1, "lapses": 1}', now() - interval '1 day',  0.4, 3, t0);

  insert into public.review_log (user_id, word_id, task_type, rating, correct, reviewed_at)
  values
    (ana, 'z1.hola',     'listen_choose', 3, true,  t0),
    (ana, 'z1.la-mesa',  'name_object',   3, true,  t0 + interval '1 minute'),
    (ana, 'z1.la-silla', 'name_object',   1, false, t0 + interval '2 minutes'),
    (ana, 'z1.la-silla', 'name_object',   3, true,  t0 + interval '3 minutes');

  insert into public.quest_progress (user_id, quest_id, status, best_accuracy, completed_at, updated_at)
  values
    (ana, 'z1.p-llegada', 'completed',   0.86, t0 + interval '10 minutes', t0 + interval '10 minutes'),
    (ana, 'z1.q1-plaza',  'in_progress', null, null,                       t0 + interval '12 minutes');

  insert into public.collectibles (user_id, kind, item_id, unlocked_at)
  values
    (ana, 'room',      'z1.cocina',   t0 + interval '10 minutes'),
    (ana, 'map_piece', 'z1.villaluz', t0 + interval '10 minutes');

  insert into public.sessions (user_id, started_at, ended_at, new_words, reviewed_words, accuracy)
  values (ana, t0, t0 + interval '15 minutes', 3, 4, 0.75);

  insert into public.journal_entries (user_id, text, created_at)
  values (ana, 'Hola. Me llamo Ana. Soy de Inglaterra.', t0 + interval '14 minutes');

  raise notice 'seed: created test players ana@example.test and bruno@example.test';
exception
  when others then
    raise warning 'seed: test data was skipped (%). The schema is not affected.', sqlerrm;
end
$seed$;
