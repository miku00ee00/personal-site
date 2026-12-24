# Operations

## Configuration

Fail fast on missing [settings](../.env.example) used by each command.
Keep secrets out of Git and replace local credentials in production.

- Rotating `ADMIN_TOKEN` invalidates [seven-day sessions](../apps/web/src/lib/server/auth/session.helper.ts) but leaves the passkey active.
  Development logs can include the sign-in token. Use a local token and redact logs.
- Rebuild after changing `NEXT_PUBLIC_APP_TIMEZONE`.
- `db:push` needs a direct `DATABASE_MIGRATION_URL` to the same database as `DATABASE_URL`.
- [Audio sync](../scripts/sync-audio.ts) loads all [server settings](../apps/web/src/lib/server/env.schema.ts).
  Both server and browser must reach `S3_PUBLIC_URL`.

## Host development

Use [Bun](../package.json) and Node.js 22.18+ (24 in Compose and CI).
Keep `.env.development` at the repository root and run the following commands there.
After [Compose setup](../README.md#getting-started), leave PostgreSQL and storage running.
Compose reserves port 3000.

```sh
docker compose stop web
just install
just dev
```

The [Justfile](../Justfile) loads `.env.example` and then `.env.development`
for local web and data tasks. `just dev` and `just start` default to port 3001.
Override it with `PORT` or `--port`. Preview a production build locally with
`just build && just start`. Use the Bun commands below for deployment.

Without just, run `bun --env-file=.env.example --env-file=.env.development run dev --port 3001`.
Reuse both flags for database, storage, build and start commands.
If uploads or playback fail on 3001, check bucket CORS overrides against
[Compose](../compose.yaml). For LAN access, add the host to
[`allowedDevOrigins`](../apps/web/next.config.mts).

## Standalone Wasm

With stable Rust managed by rustup, run `just wasm-setup` once and after
changing `wasm-bindgen`. It adds the Wasm target and installs the matching CLI
in `target/tools/`. Run `just wasm` to generate the module, JavaScript bindings
and TypeScript declarations in `target/wasm/`. The site builds independently.

## Build configuration

- [Next.js](../apps/web/next.config.mts) resolves and traces dependencies from
  the workspace root. Build output and the Compose cache live in `apps/web/.next/`.
- [Site](<../apps/web/src/app/(site)/layout.tsx>) and [terminal](../apps/web/src/app/terminal/layout.tsx)
  own separate root layouts, components and StyleX entry points. Use `#site/*`
  and `#terminal/*` for their private folders. Keep UI out of `#lib/*`.
  The shared [public services](../apps/web/src/components/public-services.component.tsx)
  handle visit counting and audio playback without rendering controls.
- If install scripts were skipped, run `bun run postinstall` to generate the
  [Shiki language list](../scripts/generate-code-languages.mts).
- Keep [Babel](../apps/web/babel.config.js) in CommonJS `.js` for Next.js.
  Keep the [site](<../apps/web/src/app/(site)/postcss.config.mts>) and
  [terminal](../apps/web/src/app/terminal/postcss.config.mts) PostCSS configs in their
  route roots so Turbopack extracts only that root's StyleX rules.
- Keep `ffmpeg-static` external for binary lookup. After upgrades, verify
  `node_modules/ffmpeg-static/ffmpeg` in `apps/web/.next/server/app/(site)/dashboard/home/page.js.nft.json`
  and test an audio import.
- Upgrade BlockNote packages together and run the [rendering tests](<../apps/web/src/app/(site)/_lib/server/content/document-render.service.test.ts>).
  Keep `@blocknote/server-util` external for React context. The `jsdom` override
  supports hosts without `require(esm)`. The [Bun patch](../patches) enables DOM storage.

## Database

Keep `site` private with a dedicated table owner. Review [tables](../apps/web/src/lib/server/db/db.table.ts)
and [views](../apps/web/src/lib/server/db/db.view.ts), back up data, then run `bun run db:push`
before building. Initialize an empty database with `bun run db:reset --if-empty`.
Compose does this automatically.

**Both commands below erase all site data in `DATABASE_URL`.** Use a disposable
database. The host shortcuts `just db-reset` and `just db-seed` ask for confirmation.
[Seeding](../scripts/seed.ts) leaves S3 untouched. Restart the server to clear cached pages.

- `bun run db:reset` restores welcome entries and the built-in playlist.
- `bun run db:seed` also adds sample data.

## Publishing and privacy

- **Show** publishes immediately, even with a future date.
- Visit counts skip requests with `Sec-Fetch-Dest: iframe` or `frame`.
  The homepage mounts the [terminal](../apps/web/src/app/terminal/layout.tsx) on first interaction.
  In desk mode (`?embed=1`), the parent handles visits, playback and
  [URL fragments](../apps/web/src/lib/shared/terminal/location.helper.ts).
  Standalone links use program paths such as `/terminal/tree?open=posts,thoughts`
  and `/terminal/less?file=README.md`. Older file and folder bookmarks still open.
- Press `:` for the shell and Tab to complete names. Run `login` (user `admin`) or
  `login --passkey` to use the same session as the dashboard. Enter the token
  only at the hidden prompt. `logout` signs out of the site.
- `ls -a` reveals the read-only virtual `.env` and local preferences in `.nestrc`.
  The virtual environment contains only public site data.
- `vim guestbook/new.md` edits a local draft. `:wq` saves and closes it.
  Confirming `guestbook publish` makes the [entry](../apps/web/src/lib/server/desk/guestbook.service.ts)
  public immediately, including the email address.
- [Upload signatures](../apps/web/src/lib/server/s3/s3.service.ts) expire after 15 minutes.
  Files remain public by URL even after discarding a draft.
  Deleting files can break posts or recordings.
- [Link previews](../apps/web/src/lib/server/actions/link-metadata.actions.ts) send URLs to Microlink.
  [PlantUML](../apps/web/src/lib/shared/content/plantuml.helper.ts) sends diagram source to `www.plantuml.com`.
- [Audio imports](../apps/web/src/lib/server/audio/audio-import.service.ts) accept MP3, M4A, WAV and FLAC up to 50 MiB and 15 minutes.
  Keep the homepage editor open until import finishes. Save the playlist to publish tracks.
  Removing a track keeps the recording.

## Deployment

1. Allow public S3 reads. Restrict listing and writes. Allow the site origin,
   PUT, GET, HEAD, `Content-Type` and `If-None-Match` in CORS.
2. Install dependencies on the target OS, [apply the schema](#database) and
   run `bun run storage:audio` to sync [built-in tracks](../apps/web/storage/audio).
3. Supply settings for both `bun run build` and `bun run start`.
   Serve over HTTPS and preserve the public host and protocol.
4. Check article rendering, sign-in, uploads, playback and FFmpeg imports.
   Allow up to 300 seconds per import.

<details>
<summary>Upgrade an existing database with local audio URLs</summary>

After syncing S3 and before restarting, set S3 paths for custom URL-only records.
Run this once for the two built-in recordings.

```sql
UPDATE site.configs c
SET value = (value - 'src' - 'spectrum_src' - 'description_src') ||
    jsonb_build_object('playback_path', id || '/track.' || ext,
                       'spectrum_path', id || '/spectrum.bin',
                       'description_path', id || '/description.vtt')
FROM (VALUES ('quiet-morning', 'wav'), ('miku', 'mp3')) AS tracks(id, ext)
WHERE c.key = 'audio.asset.' || id AND NOT (value ? 'playback_path')
  AND value->>'src' IN ('/audio/' || id || '.' || ext, '/redesign/' || id || '.' || ext,
                        '/audio/' || id || '/track.' || ext);
```

</details>
