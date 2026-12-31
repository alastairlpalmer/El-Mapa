# El Mapa del Tiempo

A browser game that teaches Castilian Spanish (Spain) to one adult beginner.
The full plan is `design/PLAN.md`. Read it before you change anything.

## Design rule

Spanish is the controls. Every task is an action in the game world, not a quiz screen.

## Work rules

1. Follow the build phases in `design/PLAN.md`. Stop at the end of each phase. Write the gate check in `production/gate-checks/`.
2. Do not add features from later phases. Put ideas in `IDEAS.md`.
3. All Spanish text, answers and quest data are in `content/`. Never write Spanish lines or correct answers in components or code.
4. TypeScript strict mode. Zod validates all content at build time (`npm run content:check`).
5. Write unit tests for the answer checker, SRS wrapper, unlock rules and sync rules before the screens that use them.
6. Every speaking task must also work with a typed answer.
7. Never put the Supabase secret key or the Claude API key in browser code or in Git. The browser uses the publishable key only.
8. The art bible (`design/art/art-bible.md`) and UX design (`design/ux/`) need owner approval before final art or screens.
9. Visual values come from `src/ui/tokens.css`. Do not hard-code colours, sizes or durations in components.
10. One variety of Spanish: Castilian. Mark each content file `review: "not_reviewed"` until a native speaker checks it.
11. If the plan is unclear, ask the owner.

## Commands

| Command                                      | Purpose                                                         |
| -------------------------------------------- | --------------------------------------------------------------- |
| `npm run dev`                                | Start the app at http://localhost:5173                          |
| `npm run check`                              | Type check, lint, content check, unit tests                     |
| `npm run art`                                | Paint the images in `assets/art/` from `scripts/art/sources/`   |
| `npm run art:village`                        | Make the pictures of the village map from its 3D model (30 min) |
| `npm run content:check`                      | Validate all files in `content/`                                |
| `npm run test`                               | Unit and content tests (Vitest)                                 |
| `npm run test:e2e`                           | End-to-end tests (Playwright; builds first)                     |
| `npm run test:db`                            | RLS tests (needs local Supabase)                                |
| `npm run build`                              | Content check, type check, production build                     |
| `npm run db:start` / `db:reset` / `db:types` | Local Supabase (needs Docker)                                   |

## Layout

| Path           | Contents                                          |
| -------------- | ------------------------------------------------- |
| `design/`      | Plan, art bible, UX design, narrative notes       |
| `content/`     | Words, quests, letters, postcards, grammar (JSON) |
| `src/app`      | App shell, layout, settings                       |
| `src/scenes`   | Phaser scenes and the React mount                 |
| `src/opening`  | The opening film with the globe                   |
| `src/engine`   | Quest runner, dialogue, tasks, unlocks            |
| `src/learner`  | SRS wrapper, mastery, stats                       |
| `src/player`   | The player's character: look, screen, faces       |
| `src/talk`     | Conversations with random people                  |
| `src/progress` | XP, levels, rewards                               |
| `src/services` | Supabase, auth, speech, answer checker            |
| `src/store`    | Zustand stores                                    |
| `src/village`  | The home page: the village map and its places     |
| `src/ui`       | Shared components and `tokens.css`                |
| `src/content`  | Zod schemas, validation, content loader           |
| `assets/`      | Art and audio (served as the public folder)       |
| `supabase/`    | Migrations, seed, Edge Functions                  |
| `tests/`       | `unit/`, `content/`, `e2e/`, `db/`                |
| `production/`  | Gate checks, playtest log                         |
| `docs/`        | Guides for set-up and content                     |

## Status

See `production/STATUS.md`.

## Writing style for documents

Short sentences. Simple words. Tables and lists, not long paragraphs.
