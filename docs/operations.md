# Operations

## Configuration

Fail fast on missing [settings](../.env.example) used by each command.
Keep secrets out of Git and replace local credentials in production.

- Rotating `AUTH_TOKEN` invalidates [seven-day sessions](../apps/web/src/services/auth/session.service.ts) but leaves the passkey active.
  Development logs can include the sign-in token. Use a local token and redact logs.
- Rebuild after changing `NEXT_PUBLIC_APP_TIMEZONE`.
- `db:push` needs a direct `DATABASE_MIGRATION_URL` to the same database as `DATABASE_URL`.
- [Audio sync](../scripts/sync-audio.ts) loads all [server settings](../apps/web/src/modules/env/env.service.ts).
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

Use the same [cache tag](../apps/web/src/modules/cache.ts)
on the page query, `generateMetadata` and `Page` so a single edit refreshes all three.
Build [JSON-LD](<../apps/web/src/app/(site)/(public)/_components/json-ld.component.tsx>) from the page data.

| Route                                                               | Cache tag     | Structured data                            |
| ------------------------------------------------------------------- | ------------- | ------------------------------------------ |
| [Home](<../apps/web/src/app/(site)/(public)/page.tsx>)              | `config:site` | `WebSite` with an optional `Person` author |
| [Posts](<../apps/web/src/app/(site)/(public)/posts/page.tsx>)       | `posts`       | `ItemList`                                 |
| [Post](<../apps/web/src/app/(site)/(public)/posts/[id]/page.tsx>)   | `post(id)`    | `BlogPosting`                              |
| [Thoughts](<../apps/web/src/app/(site)/(public)/thoughts/page.tsx>) | `thoughts`    | `ItemList`                                 |

The [RSS feed](<../apps/web/src/app/(site)/(public)/rss.xml/route.ts>) and
[sitemap](<../apps/web/src/app/(site)/(public)/sitemap.ts>) share the `posts` tag. RSS and llms.txt also depend on `config:site`.

## Standalone Wasm

With stable Rust managed by rustup, run `just wasm-setup` once and after
changing `wasm-bindgen`. It adds the Wasm target and installs the matching CLI
in `target/tools/`. Run `just wasm` to generate the module, JavaScript bindings
and TypeScript declarations in `target/wasm/`. The site builds independently.

## Build configuration

- [Next.js](../apps/web/next.config.mts) resolves and traces dependencies from
  the workspace root. Build output lives in `apps/web/.next/`.
- [Site](<../apps/web/src/app/(site)/layout.tsx>) and [terminal](../apps/web/src/app/terminal/layout.tsx)
  own separate root layouts, components and StyleX entry points. Use `#site/*`,
  `#dashboard/*` and `#terminal/*` for private folders. Keep UI out of `#modules/*`.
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
- Keep `drizzle-orm` external so Turbopack preserves the Postgres driver's
  Node.js transport registration during production builds.
- Upgrade BlockNote packages together and run the [rendering tests](<../apps/web/src/app/(site)/_services/content/document-render.service.test.ts>).
  Keep `@blocknote/server-util` external for React context. The `jsdom` override
  supports hosts without `require(esm)`. The [Bun patch](../patches) enables DOM storage.

## Database

Keep `site` private with a dedicated table owner. Review [tables](../apps/web/src/modules/db/db.table.ts)
and [views](../apps/web/src/modules/db/db.view.ts) and back up data before schema changes.
Pause writes for upgrades. For older databases without post summaries, add
nullable `title`, `character_count` and `excerpt` columns to `site.posts`.
Backfill every post, including drafts, using
[`postSaveSchema`](../apps/web/src/modules/content/post.schema.ts) before enforcing
`NOT NULL`.
Public queries filter by `status = 'show'`. When upgrading, update
`site.statistics` before removing the old `site.published_posts` and
`site.published_thoughts` views. Check external grants and dependencies first.

<details>
<summary>Upgrade an existing thoughts table without summaries</summary>

Before `db:push` or building, verify `DATABASE_MIGRATION_URL` and run this once
from the repository root if both columns are absent. The transaction uses the
[save schema](../apps/web/src/modules/content/thought.schema.ts) for every
thought, including drafts. It rolls back if any document fails validation.

```sh
bun --env-file=.env.example --env-file=.env.development - <<'TS'
import { eq, sql } from "drizzle-orm";
import { createDb } from "#db/db.factory";
import { thoughts } from "#db/db.table";
import { thoughtSaveSchema } from "#modules/content/thought.schema";

const db = createDb(process.env.DATABASE_MIGRATION_URL, 1);
try {
  await db.transaction(async (tx) => {
    await tx.execute(sql`alter table ${thoughts} add column character_count integer, add column excerpt text`);
    const { id, content, status, published_at } = thoughts;
    const rows = await tx.select({ id, content, status, published_at }).from(thoughts);
    for (const row of rows) {
      const { character_count, excerpt } = thoughtSaveSchema.parse(row);
      await tx.update(thoughts).set({ character_count, excerpt }).where(eq(id, row.id));
    }
    await tx.execute(sql`alter table ${thoughts} alter column character_count set not null,
      alter column excerpt set not null`);
  });
} finally {
  await db.$client.end();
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

- `bun run db:reset` restores welcome entries and site defaults.
- `bun run db:seed` also adds sample data.

## Publishing and privacy

- Server caches have no time-based revalidation or expiry. Writes invalidate
  [cache tags](../apps/web/src/modules/cache.ts). Out-of-band
  database changes need a matching cache purge. Rendered documents use their content as the cache key.
- **Show** publishes immediately, even with a future date.
- Visit counts skip requests with `Sec-Fetch-Dest: iframe` or `frame`.
  The homepage mounts the [terminal](../apps/web/src/app/terminal/layout.tsx) on first interaction.
  In desk mode (`?embed=1`), the parent handles visits, playback and
  [URL fragments](../apps/web/src/modules/routes/terminal/location.helper.ts).
  Standalone links use program paths such as `/terminal/tree?open=posts,thoughts`
  and `/terminal/less/README.md`. Desk links use the same program paths
  after the hash, such as `/#/less/README.md`.
- Press `:` for the shell and Tab to complete names. Run `login` (user `admin`) or
  `login --passkey` to use the same session as the dashboard. Enter the token
  only at the hidden prompt. `logout` signs out of the site. Signing in or out
  reloads the terminal, keeping the current directory but clearing shell history.
- Tree and `ls` always list the virtual `.env` and local `.nestrc` files.
  The virtual environment contains only public site data.
- Expand `guestbook/` to see all published notes. The local draft is excluded from the count.
  The [directory](../apps/web/src/app/terminal/_helpers/filesystem.helper.ts) links files to
  Less or Vim. The first matching [renderer](../apps/web/src/app/terminal/tree/_components/renders/index.tsx)
  controls the row. The `->` link opens the site URL, including from the desk.
- `cat`, `less` and `vim` share a [document cache](../apps/web/src/app/terminal/_services/document.service.ts).
  Invalidate `post(id)`, `thoughts` or `config(GUESTBOOK)` after out-of-band edits.
  [Public files](../apps/web/src/app/terminal/_services/file.service.ts) load on the server.
  Only local drafts and preferences need browser storage.
- The terminal uses internal Next.js serializers for `robots.txt` and `sitemap.xml`.
  After upgrading Next.js, compare both files with their public responses.
- The [directory](../apps/web/src/app/terminal/_services/directory.service.ts) and
  [Bash index](../apps/web/src/app/terminal/bash/page.tsx) revalidate after 10 minutes.
  Tree and Bash refresh both counters on the client. Only Tree delays the animation.
  Catch-up hearts never write likes.
- `vim guestbook/new.md` edits a local draft. `:wq` saves and closes it.
  Confirming `guestbook publish` makes the [entry](../apps/web/src/app/terminal/_actions/guestbook.actions.ts)
  public immediately, including the email address.
- [Upload signatures](../apps/web/src/modules/s3/s3.service.ts) expire after 15 minutes.
  Files remain public by URL even after discarding a draft.
  Deleting files can break posts. Use the homepage importer for recordings.
- [Link previews](<../apps/web/src/app/(site)/dashboard/_actions/link-metadata.actions.ts>) send URLs to Microlink.
  [PlantUML](<../apps/web/src/app/(site)/_components/blocknote/plantuml.helper.ts>) sends diagram source to `www.plantuml.com`.
- [Audio imports](<../apps/web/src/app/(site)/dashboard/home/_services/audio-import.service.ts>) accept MP3, M4A, WAV and FLAC up to 50 MiB and 15 minutes.
  Keep the homepage editor open until import finishes. All ready recordings publish
  immediately in ID order, independently of the homepage form.

## Deployment

1. Allow public S3 reads. Restrict listing and writes. Allow the site origin,
   PUT, GET, HEAD, `Content-Type` and `If-None-Match` in CORS.
2. Install dependencies on the target OS, [apply the schema](#database) and
   run `bun run storage:audio` to sync [built-in tracks](../apps/web/storage/audio).
3. Supply settings for both `bun run build` and `bun run start`.
   Serve over HTTPS and preserve the public host and protocol.
4. Check article rendering, sign-in, uploads, playback and FFmpeg imports.
   Allow up to 300 seconds per import.

## Site configuration and audio

The [schemas](../apps/web/src/modules/config/config.schema.ts) supply defaults
for missing fields and rows. The site includes the profile. Desk items and the
book and letter text live in the UI.
[Server reads](../apps/web/src/modules/config/config.service.ts)
use `queryConfig` for one key or `queryConfigs` for a set in one query.
Each query tags every requested key. Writes invalidate the corresponding tags.
[Dashboard saves](<../apps/web/src/app/(site)/dashboard/home/_actions/config.actions.ts>)
can replace any registered keys in one statement. Only submitted keys are written
and their `config:<key>` tags are invalidated after success.
Keep raw configuration on the server. Authentication returns only the fields needed for each challenge. The guestbook stores a flat array of public notes without a posting limit.
The public player uses `audio:library`. The admin library reads S3 directly.

### New installation

Export the [settings](../.env.example) in a private shell. Check the database
host, database name, S3 endpoint and bucket before writing. Use an empty
database and a dedicated bucket with conditional PUT and DELETE support.

```sh
bun run db:push
bun run storage:audio
bun run db:reset --if-empty
bun run build
bun run start
```

Check both tracks in Dashboard → Homepage and test playback. The guarded seed
also creates welcome entries, statistics and the guestbook. Never reset an
existing installation to upgrade it.

### Upgrade from desk.configuration

1. Pause admin, import and other writes. Keep the previous build. Back up
   PostgreSQL and take a versioned bucket snapshot. Keep backups private.
   Use the schema owner for the upgrade. Confirm both database URLs refer
   to the same database and verify the storage target.
2. Inspect legacy keys and objects. The [migration](../scripts/migrate-configs.ts)
   defaults to a read-only preflight. It checks IDs, canonical paths, nonempty
   media, spectrum and declared captions and refuses
   conflicting manifests or configuration. Review legacy titles and artists
   for private data before publishing. Resolve URL-only records manually by
   verifying the original files and recording paths relative to `audio/`.
   Restore missing media from backup. For missing built-ins, inspect their
   directories first, run `bun run storage:audio` and repeat preflight.
3. Review the reported missing manifests and keys. Apply once, then run the
   check again. Expect both lists to be empty.

```sh
umask 077
backup=$(mktemp -d)
pg_dump -Fc "$DATABASE_MIGRATION_URL" -f "$backup/site.dump"
psql "$DATABASE_MIGRATION_URL" -c "select current_database(), key from site.configs order by key"
aws --endpoint-url "$S3_ENDPOINT" s3 ls "s3://$S3_BUCKET/audio/" --recursive
bun --conditions=react-server scripts/migrate-configs.ts
bun --conditions=react-server scripts/migrate-guestbook.ts
# After checking the plan and backups
bun --conditions=react-server scripts/migrate-configs.ts --apply
bun --conditions=react-server scripts/migrate-guestbook.ts --apply
bun --conditions=react-server scripts/migrate-configs.ts
```

For a guestbook-only upgrade, use the same backup and write pause and run
only the [guestbook migration](../scripts/migrate-guestbook.ts) twice, first
without and then with `--apply`. It archives the original object under
`desk.guestbook.legacy`, copies only visible entries into the array and
replaces the statistics view in one transaction. Repeated runs keep the array.
Keep the archive private.

Use a configured AWS CLI profile for the listing. The script imports the intro
from `desk.configuration.items` into `site`, using defaults for missing fields.
Old selections, display overrides and custom book and letter text remain in the
legacy row only. **Review every S3 recording before deployment.** All complete
recordings will be public, including previously unselected tracks.

S3 and PostgreSQL commit independently. The script conditionally creates and
verifies manifests, then rechecks the input and inserts the missing site row under
a table lock in one transaction. After interruption fix the reported cause
and repeat preflight and apply. Matching data is reused. Retain old rows and
media for rollback. No startup migration or automatic cleanup runs.

Build and deploy with a fresh Next cache, purge any CDN copies and check
the home page, RSS, Terminal, guestbook, counts, admin access and playlist
before resuming writes. To roll back while writes are paused, restore the
pre-upgrade database dump (including the guestbook and statistics view),
restore the previous build and purge its caches.
If writes resumed, pause again, restore the dump to a separate database with
`pg_restore -d "$RESTORE_URL" "$backup/site.dump"` and reconcile later changes
and bucket versions before switching. Review cleanup separately.

### Storage maintenance

Only publish `title`, `artist`, `duration` and `file` in
`audio/<id>/metadata.json`. Write it last, after `track.mp3` or `track.wav`,
`spectrum.bin` and optional `description.vtt`. Keep source URLs, credentials
and jobs private. Known URLs in a public bucket can be read directly, including
incomplete recordings and uploaded originals.

Deleting audio or spectrum files removes a track from playback. Delete metadata last.
For external changes pause writes, verify files and manifests in the uncached
admin library, preview the audio and check ID order. Purge
`audio:library`, affected configuration tags and CDN objects on every instance,
or rebuild and redeploy with empty caches. Check playback in a new session.
