# Operations

## Worktrees

The [local tasks](../just/compose.just) identify shared services by the Git
common directory and each checkout's data by its absolute path. Moving either
can make existing data appear missing. Changing `DEV_ID` keeps the data but
changes the passkey domain and allowed upload origin.

- Before moving, pause writes, export the `site` schema's data with
  `pg_dump --schema=site --data-only --no-owner --no-acl` and copy the bucket.
  Run `just down` in the old checkout and keep the backups until verification.
- In the new checkout, run `SEED=none just up`, restore as the owner shown
  by `just status` and copy the objects. Update stored absolute URLs. Check
  row counts, links and playback before removing old data.
- To discard a worktree's data, run `just uninstall` from its original path
  before deleting the checkout. To clean host files, stop Web first and
  preview with `just clean --all --dry-run`. **Full cleanup can delete
  untracked source files and dependencies.**

### Sample data

Startup applies the schema and seeds only a fresh database. For later schema
changes, review the target and run `just db-push`. If seeding is interrupted,
rerun `just seed dev` or `just seed init` with the original dataset. This
restores missing entries, including ones you intentionally deleted.
**Reset also erases passkeys and uploads.**

### Local access

`just trust` trusts certificates issued by the shared CA. Only distribute
the public `dev-proxy-ca.pem`. Run `just untrust` before replacing the CA.
For manual setup, import the PEM on the browser host. On Linux, install
`libnss3-tools` or `nss-tools` before trusting existing Chromium or Firefox profiles.

Use the endpoints from `just status` and secrets from `.env.credentials`.

- PostgreSQL needs the full URI for TLS routing and verification. Run
  `psql` from the checkout root so the CA path resolves. Use `SITE_DB_PASSWORD`.
  The login and database names must match.
- For S3, use the bucket name as the access key, `SITE_STORAGE_SECRET` as
  the secret, path-style addressing and region `us-east-1`.

### Production preview

Test prefetching and live weather in a production build. Development skips
automatic prefetching and uses local weather samples. To simulate latency, set `NEXT_DELAY_MS` and `DB_DELAY_MS`
on `just start` only. Cached reads skip the database delay. Lighthouse runs
inside the Web container, so target `http://localhost:3000`.

## Deployment

Use Node.js 24 and pnpm 12 on the target OS. Provide [settings](../apps/web/src/modules/env/env.schema.ts)
at build time and runtime. Replace local credentials and keep secrets out of Git.
Rebuild after changing `NEXT_PUBLIC_APP_TIMEZONE`.

- Verify the database host and name. Keep the `site` schema private with a
  dedicated owner. Set `DATABASE_MIGRATION_URL` to a direct connection to
  the same database as `DATABASE_URL`. Budget `DB_MAX_CONNECTIONS` per Web pool.
  Failed pool initialization retries on the next lookup. Queries are never replayed.
- Use a dedicated S3 bucket supporting conditional PUT and DELETE. Allow
  public object reads and restrict listing and writes. Allow the site origin,
  PUT, GET, HEAD, `Content-Type` and `If-None-Match` in CORS. Both the server
  and browser must reach `S3_PUBLIC_URL`. Set `S3_PRESIGN_ENDPOINT` when
  browser uploads need a different endpoint from the server.
- Serve over HTTPS and preserve the public host and protocol. On every host,
  have a trusted proxy overwrite or strip incoming `x-vercel-ip-latitude`
  and `x-vercel-ip-longitude` headers. Allow 300 seconds for audio imports,
  including time to finish publishing after the 270-second preparation deadline.
- For Vercel metrics, enable Web Analytics and Speed Insights in the project.

### New installation

Verify the database is empty and the bucket is correct. Run these commands
from the repository root.

```sh
pnpm install --frozen-lockfile
pnpm --dir apps/web run db:push
pnpm exec tsx --conditions=react-server scripts/seed.ts init
pnpm --dir apps/web run build
pnpm --dir apps/web run start
```

Outside local Compose, `init` skips populated databases and `dev` is disabled.
To add missing built-in tracks on an existing site, run
`pnpm exec tsx --conditions=react-server scripts/sync-audio.ts` with all server settings.
Check sign-in, article rendering, uploads, both tracks and an FFmpeg import.

### Upgrade checks

- Preserve [serverExternalPackages](../apps/web/next.config.mts) for
  Drizzle's Node.js transport, BlockNote's React context and FFmpeg binary lookup.
  Verify `ffmpeg-static/ffmpeg` in the dashboard home page's production trace.
- Upgrade BlockNote packages together and run the [rendering tests](<../apps/web/src/app/(site)/_services/content/document-render.service.test.ts>).
  The jsdom override supports hosts without `require(esm)`. The [patch](../patches) enables DOM storage.
- After Next.js upgrades, compare the terminal's `robots.txt` and `sitemap.xml`
  with their public responses. The terminal uses internal serializers.
- Keep separate PostCSS configs in each route root to isolate StyleX output.
  Both must share compiler options with Turbopack.

## Data maintenance

Pause writes and back up data before schema changes. If `db:push` skips a
changed `site.statistics` view, stop the app, run `DROP VIEW IF EXISTS site.statistics;`
as the owner and reapply the schema. Verify columns and restore custom grants
before restarting.

### Publishing and caches

**Show publishes immediately, even with a future date.** Direct SQL bypasses
validation and cache invalidation. Site content can stay cached indefinitely.
After external changes, purge the affected [tags](../apps/web/src/modules/cache.ts)
on every instance and evict affected CDN objects, or redeploy with empty caches.

- For posts, purge both the list and individual post tags. Verify the signed-out
  page, metadata, JSON-LD, RSS and sitemap. Confirm hidden posts are inaccessible.
- For thoughts, purge the thoughts tag. For settings, purge each changed
  `config:<key>`. Site settings also affect RSS and llms.txt.
- For audio, purge `audio:library`. The admin library reads S3 directly.
  Check public playback in a fresh session.

### Image dimensions

`just backfill-images` downloads referenced images, including those in drafts.
Use `--refresh` for images replaced at the same URL. Back up before adding
`--apply`. On a deployed site, use
`pnpm exec tsx --conditions=react-server scripts/backfill-images.ts --apply`.
Retry failed downloads or concurrent edits and [purge affected tags](#publishing-and-caches).

### Audio

Imports publish independently of the homepage form. Keep the editor open
until completion. For manual changes, pause writes. Upload the track,
spectrum and optional captions before writing `audio/<id>/metadata.json`.
Delete metadata last when removing a track. Check the admin library for
missing files and correct ID order, then [refresh public caches](#publishing-and-caches).

## Privacy

- Rotating `AUTH_TOKEN` invalidates sessions and leaves the passkey active.
  Development logs can contain the token. Redact them before sharing.
- Anyone with an object URL can read the file, including draft uploads,
  discarded originals and incomplete recordings. Deleting an upload can break published posts.
- Link previews send URLs to Microlink. PlantUML sends diagram source to
  `www.plantuml.com`. Live weather sends approximate coordinates to Open-Meteo.
  Keep its [attribution](https://open-meteo.com/en/licence) and review the
  [free API terms](https://open-meteo.com/en/terms) before commercial use.
