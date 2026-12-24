# Open the game to other people

The game is ready for accounts, but new accounts are **closed**. Only the owner can log in.
Anyone with the address can play on their own device.

The address of the game: https://el-mapa.alastair-lpalmer.workers.dev/
If the address changes, change `og:url` and `og:image` in `index.html` too.

## Before you open accounts

| #   | Step                                                                                                                                                                                                  | Why                                                                                               |
| --- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| 1   | **Done on 24 December 2026.** The migration `20261224090232_public_accounts.sql` is in the live database                                                                                              | "Delete my account" needs it. It also limits the size of saved data.                              |
| 2   | Supabase > **Authentication > URL Configuration**: set **Site URL** to `https://el-mapa.alastair-lpalmer.workers.dev`, and add `https://el-mapa.alastair-lpalmer.workers.dev/**` to **Redirect URLs** | The links in the emails must open the game.                                                       |
| 3   | Supabase > **Authentication > Emails > SMTP Settings**: add an email sender (for example Resend or Brevo)                                                                                             | Without it, Supabase sends emails to your own team only. Other players cannot get a new password. |
| 4   | Supabase > **Authentication > Sign In / Providers > Email**: turn **Confirm email** on                                                                                                                | It stops accounts with a wrong or a false email. Do step 3 first.                                 |
| 5   | Read `privacy/index.html`. Add a contact address that you want to show                                                                                                                                | People must be able to reach you about their data. The page now gives the GitHub project page.    |
| 6   | A native speaker reads `production/native-check/`                                                                                                                                                     | No native speaker has checked the Spanish.                                                        |

## Open accounts

Supabase > **Authentication > Sign In / Providers**: turn **Allow new users to sign up** on.
The game asks the server, so the front door shows **Log in or create an account** on the next visit. No new build is needed.

To close accounts, turn it off. Players who have an account can still log in.

## After the launch

| Check                                                | Where                                                                   |
| ---------------------------------------------------- | ----------------------------------------------------------------------- |
| Database size (the free plan has 500 MB)             | Supabase > **Reports > Database**                                       |
| Too many new accounts from one source                | Supabase > **Authentication > Users**. Turn on CAPTCHA if this happens. |
| The free project pauses after a week with no players | Supabase sends an email. See `supabase-setup.md`, part G                |
| There are no automatic backups on the free plan      | See `supabase-setup.md`, part G                                         |
