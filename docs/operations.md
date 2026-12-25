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

Use [Bun](../package.json) and Node.js 22.18+ (24 in CI).
Keep `.env.development` at the repository root and run commands there.
[`just services`](../Justfile) starts PostgreSQL and S3 with [Compose](../compose.yaml).

The [Justfile](../Justfile) loads `.env.example` and then `.env.development`
for local web and data tasks. `just dev` and `just start` default to port 3000.
Override it with `PORT` or `--port`. Preview a production build locally with
`just build && just start`. Use the Bun commands below for deployment.

Without just, run `bun --env-file=.env.example --env-file=.env.development run dev`.
Reuse both flags for database, storage, build and start commands.
If uploads or playback fail, check bucket CORS overrides against
[Compose](../compose.yaml). For LAN access, add the host to
[`allowedDevOrigins`](../apps/web/next.config.mts).

## Public pages

Each [public page](<../apps/web/src/app/(site)/(public)/>) sets `instant = false`
to skip instant navigation validation for its segment. Streaming stays enabled.
On a slow connection, click a post in `/posts`. The
[curtain](<../apps/web/src/app/(site)/(public)/_components/page-transition/page-transition.hook.ts>)
should rise immediately and show **Post** until the destination path is active
and the [shared loading marker](<../apps/web/src/app/(site)/(public)/loading.tsx>) disappears.

Use the same [cache tag](../apps/web/src/lib/server/cache/cache-tags.const.ts)
on the page query, `generateMetadata` and `Page` so a single edit refreshes all three.
Build [JSON-LD](../apps/web/src/components/json-ld.component.tsx) from the page data.

| Route                                                               | Cache tag  | Structured data                            |
| ------------------------------------------------------------------- | ---------- | ------------------------------------------ |
| [Home](<../apps/web/src/app/(site)/(public)/page.tsx>)              | `desk`     | `WebSite` with an optional `Person` author |
| [Posts](<../apps/web/src/app/(site)/(public)/posts/page.tsx>)       | `posts`    | `ItemList`                                 |
| [Post](<../apps/web/src/app/(site)/(public)/posts/[id]/page.tsx>)   | `post(id)` | `BlogPosting`                              |
| [Thoughts](<../apps/web/src/app/(site)/(public)/thoughts/page.tsx>) | `thoughts` | `ItemList`                                 |

The [RSS feed](<../apps/web/src/app/(site)/(public)/rss.xml/route.ts>) and
[sitemap](<../apps/web/src/app/(site)/(public)/sitemap.ts>) share the `posts` tag.

## Standalone Wasm

With stable Rust managed by rustup, run `just wasm-setup` once and after
changing `wasm-bindgen`. It adds the Wasm target and installs the matching CLI
in `target/tools/`. Run `just wasm` to generate the module, JavaScript bindings
and TypeScript declarations in `target/wasm/`. The site builds independently.

## Build configuration

- [Next.js](../apps/web/next.config.mts) resolves and traces dependencies from
  the workspace root. Build output lives in `apps/web/.next/`.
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
and [views](../apps/web/src/lib/server/db/db.view.ts) and back up data before schema changes.
Pause writes for upgrades. For older databases without post summaries, add
nullable `title`, `character_count` and `excerpt` columns to `site.posts`.
Backfill every post, including drafts, using
[`postSaveSchema`](../apps/web/src/lib/shared/content/post.schema.ts) before enforcing
`NOT NULL`.
Public queries filter by `status = 'show'`. When upgrading, update
`site.statistics` before removing the old `site.published_posts` and
`site.published_thoughts` views. Check external grants and dependencies first.

<details>
<summary>Upgrade an existing thoughts table without summaries</summary>

Before `db:push` or building, verify `DATABASE_MIGRATION_URL` and run this once
from the repository root if both columns are absent. The transaction uses the
[save schema](../apps/web/src/lib/shared/content/thought.schema.ts) for every
thought, including drafts. It rolls back if any document fails validation.

```sh
bun --env-file=.env.example --env-file=.env.development - <<'TS'
import postgres from "postgres";
import { thoughtSaveSchema } from "./apps/web/src/lib/shared/content/thought.schema";

const sql = postgres(process.env.DATABASE_MIGRATION_URL);
try {
  await sql.begin(async (tx) => {
    await tx`alter table site.thoughts add column character_count integer, add column excerpt text`;
    for (const row of await tx`select id, content, status, published_at from site.thoughts`) {
      const { character_count, excerpt } = thoughtSaveSchema.parse({
        ...row, published_at: row.published_at.toISOString(),
      });
      await tx`update site.thoughts set character_count = ${character_count},
        excerpt = ${excerpt} where id = ${row.id}`;
    }
    await tx`alter table site.thoughts alter column character_count set not null,
      alter column excerpt set not null`;
  });
} finally {
  await sql.end();
}
TS
```

Check that the public count and excerpts match visible entries. Deploy the
updated app before resuming writes.

</details>

Use the [seed script](../scripts/seed.ts) as a reference for imports. Direct SQL
writes bypass document and visibility validation.

Run `bun run db:push` before building. To add welcome entries locally, run `just storage-audio` and
`bun --env-file=.env.example --env-file=.env.development run db:reset --if-empty`.

**Both commands below erase all site data in `DATABASE_URL`.** Use a disposable
database. The host shortcuts `just db-reset` and `just db-seed` ask for confirmation.
[Seeding](../scripts/seed.ts) leaves S3 untouched. Restart the server to clear cached pages.

- `bun run db:reset` restores welcome entries and the built-in playlist.
- `bun run db:seed` also adds sample data.

## Publishing and privacy

- Server caches have no time-based revalidation or expiry. Writes invalidate
  [cache tags](../apps/web/src/lib/server/cache/cache-tags.const.ts). Out-of-band
  database changes need a matching cache purge. Rendered documents use their content as the cache key.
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
