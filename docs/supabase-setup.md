# Supabase set-up

Supabase is the backend of the game: login, and the online copy of your progress.
The game also runs without it. Then progress stays on one device only.

## A. Create the hosted project (one time)

1. Go to <https://supabase.com> and log in. Click **New project**.
2. Name it `el-mapa-del-tiempo`. Choose a region near you. Save the database password in your password manager.
3. Wait until the project is ready (about 2 minutes).

## B. Connect the game to the project

4. In the dashboard, open **Project Settings > API Keys**.
5. In the project folder, copy the file `.env.example` to `.env.local`. Put two values in it:
   - `VITE_SUPABASE_URL`: the project URL (`https://<project-ref>.supabase.co`). It is under **Project Settings > Data API**.
   - `VITE_SUPABASE_PUBLISHABLE_KEY`: the **publishable** key. It starts with `sb_publishable_`.
6. Do **not** use the keys on the "Legacy API keys" tab (`anon`, `service_role`). Do **not** put a secret key (`sb_secret_...`) in any file of this project. The game refuses to start Supabase with a secret key.

## C. Create the tables in the hosted project

7. Run `npx supabase login`. A browser window opens. Confirm.
8. Run `npx supabase link --project-ref <project-ref>`. The project ref is the first part of the project URL.
9. Run `npx supabase db push`. This runs the SQL files in `supabase/migrations/`. It creates the 7 tables and the security rules.
10. Never change tables by hand in the dashboard. Every change is a new migration file, then `npx supabase db push` again.

## D. Login settings in the dashboard

The game logs in with email and password (owner decision 2, changed 2026-12-23). The game calls `signInWithPassword` only. It never signs anyone up and never sends a login email, so no email sender and no email templates are needed.

11. Open **Authentication > Sign In / Providers > Email**. Email must be on. Turn **Confirm email** off.
12. Open **Authentication > Users**. Click **Add user > Create new user**. Type your email and a password. Tick **Auto Confirm User**.
13. Open **Authentication > Sign In / Providers**. Turn **Allow new users to sign up** off. Now nobody else can make an account.
14. Forgot the password? Open **Authentication > Users**, open your user, and set a new password there.

## E. Local development (optional, needs Docker)

15. Start Docker Desktop. Then run `npm run db:start`. The first start downloads several images and takes some minutes.
16. The command prints a local URL and a publishable key. To play against the local database, put these two values in `.env.local`.
17. `npm run db:reset` deletes the local database, runs all migrations, and loads the test data from `supabase/seed.sql`. Test players: `ana@example.test` and `bruno@example.test`.
18. Local test players log in with the password `test-password`.
19. `npm run db:types` writes `src/types/database.ts` again from the local database. Run it after every new migration.
20. `npx supabase stop` stops the local database.

## F. Security tests

21. With local Supabase running: `npx vitest run -c vitest.db.config.ts`. These tests create two test players and check that one player cannot see or change the other player's rows. They skip when local Supabase is not running. They never run against the hosted project.
22. Without Docker, the same rules can be checked on a plain Postgres. See the first lines of `tests/db/plain-postgres/auth_stub.sql`.

## G. Free plan: two things to know

- **Pausing.** A Free project pauses after about one week with little activity. Playing every day keeps it active. If it pauses, open the dashboard and click **Restore**. The data is kept. The game still works on the device during the pause, and syncs later.
- **No backups.** The Free plan has no automatic backups. Use the "Export save" button in the game settings (from Phase 3) as your backup, or move to a paid plan later.
