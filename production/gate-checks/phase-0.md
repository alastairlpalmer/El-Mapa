# Gate check: Phase 0 (Setup)

Date: 2026-12-21. Result: **NOT PASSED YET.** Four items need the owner.

## "Done when" criteria from the plan

| Criterion                              | Status           | Evidence                                                                                     |
| -------------------------------------- | ---------------- | -------------------------------------------------------------------------------------------- |
| The app runs                           | Pass             | `npm run dev`. Playwright smoke test passes on desktop and phone sizes.                      |
| A sample content file passes the check | Pass             | `npm run content:check`: 0 errors. The Prologue content is the sample.                       |
| The player can log in                  | **Not verified** | The login screen and service are built and unit-tested. No real Supabase project exists yet. |
| A test row saves to Supabase           | **Not verified** | The profile form is built and unit-tested. It needs a real Supabase project.                 |

## Phase 0 task list

| Task                                                  | Status                | Notes                                                                                                                                    |
| ----------------------------------------------------- | --------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| Clone Claude Code Game Studios, /start, /setup-engine | **Not done**          | The session could not get the template repository. The project uses the same folder layout and `project.yaml` (`modes.rigor: standard`). |
| React, TypeScript strict, lint, formatting            | Done                  | `npm run check`                                                                                                                          |
| Vitest, Playwright                                    | Done                  | 193 unit and content tests. 4 end-to-end tests.                                                                                          |
| Phaser 4                                              | Done                  | Placeholder scene only                                                                                                                   |
| Design tokens in `src/ui/tokens.css`                  | Done                  | Contrast check: `node design/art/contrast-check.mjs`                                                                                     |
| Supabase migration: all tables and RLS                | Done, partly verified | Applied on plain Postgres 16 with a stand-in `auth` schema. 58 SQL checks pass. Not run on real Supabase.                                |
| Email login                                           | Built, not verified   | See above                                                                                                                                |
| Generated TypeScript types                            | **Hand-written**      | Regenerate with `npm run db:types`                                                                                                       |
| Art bible                                             | Draft                 | `design/art/art-bible.md`. Needs owner approval.                                                                                         |
| UX design                                             | Draft                 | `design/ux/`. Needs owner approval.                                                                                                      |
| Zod schemas for all content types                     | Done                  | `src/content/schema.ts`, `docs/content-schema.md`                                                                                        |
| Build script that checks all content                  | Done                  | Runs before every build                                                                                                                  |

## What the owner must do to pass the gate

1. Create the Supabase project. Follow `docs/supabase-setup.md`. Put the two values in `.env.local`.
2. Run `npm run dev`. Log in with your email. Type your name. Select **Save**. Look for "Saved to Supabase".
3. On a computer with Docker: `npm run db:start`, `npm run db:reset`, `npm run db:types`, `npm run test:db`.
4. Read and approve (or change) the art bible and the UX design.
5. Answer the open decisions in `production/decisions.md`.
6. Decide about the studio template (decision 1 in that file).

## Not in Phase 0 (by design)

- Quest runner, task screens, text-to-speech, SRS, IndexedDB sync: Phase 1.
- Final art, animation, voices, sound: Phase 1 vertical slice, after approval.
