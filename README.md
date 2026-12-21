# El Mapa del Tiempo

A browser game that teaches Castilian Spanish through exploration, world building and time travel.
Plan: [`design/PLAN.md`](design/PLAN.md). Status: [`production/STATUS.md`](production/STATUS.md).

## Start

1. Install Node.js 22.
2. `npm install`
3. Copy `.env.example` to `.env.local`. Fill in the two Supabase values ([guide](docs/supabase-setup.md)). The game also runs without them, on one device only.
4. `npm run dev`, then open http://localhost:5173

## Check

- `npm run check`: type check, lint, content check, unit tests
- `npm run test:e2e`: end-to-end tests
- `npm run test:db`: database security tests (needs local Supabase and Docker)

## Documents

| Document                | Path                                 |
| ----------------------- | ------------------------------------ |
| Art bible (draft)       | `design/art/art-bible.md`            |
| UX design (draft)       | `design/ux/README.md`                |
| Prologue notes          | `design/narrative/prologue-notes.md` |
| Content guide           | `docs/content-schema.md`             |
| Supabase set-up         | `docs/supabase-setup.md`             |
| Decisions for the owner | `production/decisions.md`            |
| Phase 0 gate check      | `production/gate-checks/phase-0.md`  |
