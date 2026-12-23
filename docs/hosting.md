# Hosting on Cloudflare (free)

The game is a static site. Cloudflare Workers serves it from the `dist` folder.

| File              | Purpose                                                       |
| ----------------- | ------------------------------------------------------------- |
| `wrangler.jsonc`  | Worker name `el-mapa`, build command, `dist` as static files  |
| `.env.production` | Supabase URL and publishable key (public values, safe in Git) |
| `.node-version`   | Node 22 for the Cloudflare build                              |

## Set-up (once)

1. Cloudflare dashboard > **Workers & Pages** > the Worker **el-mapa** > **Settings** > **Builds**.
2. Git repository: **El-Mapa**. Production branch: the repository's default branch.
3. Build command: leave empty (`wrangler.jsonc` runs `npm run build`). Deploy command: `npx wrangler deploy`.
4. Every push to the production branch builds and deploys the game.

The address is shown on the Worker's page (`el-mapa.<your-subdomain>.workers.dev`).

## Privacy

- Anyone with the address can open the game and play on their own device.
- Nobody can log in except the owner: new sign-ups are off in Supabase.
- For a lock page before the game, add **Cloudflare Access** to the Worker (free for up to 50 people).
