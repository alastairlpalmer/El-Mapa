# AI writing feedback (Phase 4)

The game can check the player's journal pages and letters. A character also
writes back to each letter. This uses the Claude API through a Supabase Edge
Function. The feature is **off** until the owner turns it on.

## How it works

| Part                     | File                                              | What it does                                                               |
| ------------------------ | ------------------------------------------------- | -------------------------------------------------------------------------- |
| Rules (shared)           | `supabase/functions/_shared/writingCore.ts`       | Request and result checks, prompt, JSON schema, reply word rule, stand-in. |
| Edge Function            | `supabase/functions/ai-feedback/index.ts`         | Checks the login, counts the call, asks Claude, checks the answer.         |
| Daily limit              | `supabase/migrations/20261223120000_ai_usage.sql` | `claim_ai_call()`: 50 calls for each player each day (UTC).                |
| Browser service          | `src/services/writingFeedback.ts`                 | Calls the Edge Function. Never calls Claude directly.                      |
| Screens                  | `src/ui/screens/WritingFeedback.tsx`              | "Get feedback" under each journal page. Letters under the journal.         |
| Letter prompts (content) | `content/zones/zone1/zone.json` → `letterPrompts` | Who the player writes to, and when the letter opens.                       |

Rules that the code enforces:

- At most 3 corrections and exactly one tip, in simple English.
- A reply uses only words the player has met, the player's own words and names, plus at most 2 new words. The new words are listed with English. A reply that breaks this rule is not shown (the feedback still is).
- The API key is only in the Edge Function secrets. The browser has only the publishable key.

## Modes (`VITE_AI_FEEDBACK`)

| Value          | Effect                                                        |
| -------------- | ------------------------------------------------------------- |
| not set, `off` | Hidden. The live game today.                                  |
| `on`           | Uses the Edge Function. Needs Supabase and a login.           |
| `stand-in`     | A test model in the browser. No key, no network. Used by e2e. |

## Turn it on (owner)

1. Create a Claude API key in the Claude Console (platform.claude.com). Add a spend limit there.
2. Supabase dashboard → Edge Functions → Secrets: add `ANTHROPIC_API_KEY`. Never put it in Git or in `.env` files.
3. Apply the migration and deploy the function (Claude can do this with the Supabase connector, or: `npx supabase db push` and `npx supabase functions deploy ai-feedback`).
4. Cloudflare → the el-mapa Worker → Settings → Build → Variables: add `VITE_AI_FEEDBACK` = `on`. Then redeploy.

Optional secrets: `AI_MODEL` (default `claude-opus-5-6`; `stand-in` for a test without cost), `AI_DAILY_LIMIT` (default 50, maximum 200).

## Cost (estimate)

Model: Claude Opus 5.6 ($4 per million input tokens, $20 per million output tokens).
One call is about 1,500 input tokens and up to about 800 output tokens: about **2 US cents**.
At the daily limit of 50 calls: about $1 a day. Normal play (5 to 10 calls a day): about $3 to $6 a month.

Claude Opus 5.6 needs the standard 30-day data retention on the API account.

## Check the SQL and the function without Docker

```sh
# Plain Postgres (see tests/db/plain-postgres/auth_stub.sql)
psql -d scratch -f tests/db/plain-postgres/auth_stub.sql
for f in supabase/migrations/*.sql; do psql -d scratch -f "$f"; done
psql -d scratch -f tests/db/plain-postgres/ai_usage_checks.sql   # ALL AI CHECKS PASSED

npm run functions:check   # type check of the Edge Function with Deno
```
