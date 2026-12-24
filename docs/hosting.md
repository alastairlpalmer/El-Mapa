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

## Files and speed

| File                           | Purpose                                                                                     |
| ------------------------------ | ------------------------------------------------------------------------------------------- |
| `assets/_headers`              | Security rules and cache times. A new outside service must be added to `connect-src` there. |
| `assets/404.html`              | The page for a wrong address                                                                |
| `vite.config.ts` (`workbox`)   | What the browser saves. First visit: code and fonts, about 3 MB.                            |
| `scripts/vite/offlineFiles.ts` | Writes the list for "Download all files" (about 64 MB)                                      |

Pictures and voices are saved when the player meets them. A changed picture shows on the visit after the next one, because its name stays the same.

## Privacy

- Anyone with the address can open the game and play on their own device.
- Nobody can log in except the owner: new sign-ups are off in Supabase. To open them, see `launch.md`.
- For a lock page before the game, add **Cloudflare Access** to the Worker (free for up to 50 people).
