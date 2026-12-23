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

The game logs in with email and a 6-digit code (owner decision 2, 2026-12-23). The email also holds a link. The game checks the code with `verifyOtp({ type: 'email' })`, which works for a new player and for a known player.

11. Open **Authentication > URL Configuration**.
    - **Site URL**: `http://localhost:5173` for now. Change it to the real address when the game is hosted.
    - **Redirect URLs**: add `http://localhost:5173/**` and `http://localhost:4173/**`. Later, add the hosted address too.
12. Open **Authentication > Sign In / Providers > Email**. Email must be on. Set **Email OTP length** to `6`. No password.
13. Free projects made after 3 June 2026 cannot change the email text with the built-in sender. Connect your own sender first: **Authentication > Emails > SMTP Settings** (for example Resend, which has a free plan).
14. Then open **Authentication > Emails** and put the code in two templates:
    - **Magic Link** (a known player)
    - **Confirm signup** (the first email to a new player)

    Example body for both:

    ```html
    <p>Your code for El Mapa del Tiempo: <strong>{{ .Token }}</strong></p>
    <p>Or open this link on this device: <a href="{{ .ConfirmationURL }}">Log in</a></p>
    ```

15. Without step 13, the email has only the link. The link works on the device where you open it, but the code box in the game cannot be used.

## E. Local development (optional, needs Docker)

15. Start Docker Desktop. Then run `npm run db:start`. The first start downloads several images and takes some minutes.
16. The command prints a local URL and a publishable key. To play against the local database, put these two values in `.env.local`.
17. `npm run db:reset` deletes the local database, runs all migrations, and loads the test data from `supabase/seed.sql`. Test players: `ana@example.test` and `bruno@example.test`.
18. Local login emails are not really sent. Read them at <http://127.0.0.1:54324> and click the link there.
19. `npm run db:types` writes `src/types/database.ts` again from the local database. Run it after every new migration.
20. `npx supabase stop` stops the local database.

## F. Security tests

21. With local Supabase running: `npx vitest run -c vitest.db.config.ts`. These tests create two test players and check that one player cannot see or change the other player's rows. They skip when local Supabase is not running. They never run against the hosted project.
22. Without Docker, the same rules can be checked on a plain Postgres. See the first lines of `tests/db/plain-postgres/auth_stub.sql`.

## G. Free plan: two things to know

- **Pausing.** A Free project pauses after about one week with little activity. Playing every day keeps it active. If it pauses, open the dashboard and click **Restore**. The data is kept. The game still works on the device during the pause, and syncs later.
- **No backups.** The Free plan has no automatic backups. Use the "Export save" button in the game settings (from Phase 3) as your backup, or move to a paid plan later.
