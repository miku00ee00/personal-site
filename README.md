# Personal Site

An English-only personal site and single-owner CMS using Next.js 16, React 19,
BlockNote, Supabase, StyleX, and Bun. Development rules live in [AGENTS.md](./AGENTS.md).

## Getting Started

Use the Bun version in `package.json`, Node.js 20.9+, and Docker for local Supabase.

```bash
bun install
bun run supabase:setup
```

Setup writes local credentials to `.env.development`, preserving other values.
Add `ADMIN_TOKEN`, then run `bun run dev`. Open [the site](http://localhost:3000),
[sign in](http://localhost:3000/auth), or visit [Studio](http://localhost:54323).
For hosted Supabase, configure its keys instead of running local setup.

### Environment Variables

- `ADMIN_TOKEN`: Server-only dashboard token; missing or empty disables login.
- `SUPABASE_URL`: Supabase API URL used by the server.
- `SUPABASE_ANON_KEY`: Server-side key for reads subject to anonymous row policies.
- `SUPABASE_SERVICE_ROLE_KEY`: Server-only content and storage key.
- `NEXT_PUBLIC_APP_TIMEZONE`: Optional display and editor timezone.

Keep environment files out of Git and restart after changes. Sessions last seven
days; rotating `ADMIN_TOKEN` invalidates them. Supabase Auth is not used.
Development allows IPv4 origins (`*.*.*.*`) and IPv6 loopback.

## Development

- Develop: `bun run dev`
- Build / serve: `bun run build` / `bun run start`
- Check formatting, lint, and types: `bun run check`
- Fix affected files: `bun run fmt:fix -- <paths>` / `bun run lint:fix -- <paths>`
- Test: `bun run test`

To test a production build with the local development database, run
`bun --env-file=.env.development run build` and then
`bun --env-file=.env.development run start`.

### Verification

Format and lint affected files, review the diff, then run `bun run check`, relevant
tests, and `git diff --check`. Build after runtime, routing, or caching changes;
verify changed UI flows in a browser, including authorization, saves, uploads, and
narrow layouts. Colocated tests cover data integrity, authorization, compatibility,
and domain logic.

`bun scripts/verify-desk-rpc.ts` verifies permissions, concurrent updates, audio
ownership, migration, and fixtures in an isolated temporary database inside local
Supabase. It leaves application data intact; `SUPABASE_DB_CONTAINER` overrides the
container. GitHub Actions runs checks and tests. Husky runs non-mutating
`bun run check` before commits; `bun run prepare` reinstalls the hook.

## Content and Files

Posts and Thoughts use BlockNote, manual saving, visibility, and publish time.
New entries start hidden; Show publishes regardless of publish time. Post titles
come from the first top-level heading and must be at most 500 characters;
Thoughts need no title. Content retains its original language. Public routes are
`/`, `/posts`, `/posts/<uuid>`, `/thoughts`, and `/system`; mutations invalidate
Cache Components tags.

The server renders read-only documents and highlights code with the full Shiki
language set. The dashboard editor offers the full list of language IDs and
uses Shiki's web preset for live highlighting. Other languages retain their IDs
and appear as plain text while editing. Readers load image previews on demand.

`/dashboard/home` edits introduction, social links, book/note copy, terminal
passages, and playlists. Save publishes the whole form; Discard restores the saved
state. Failed saves retain inputs, and leaving prompts for unsaved changes. Drafts
exist only in page memory. Audio processing runs independently: browser uploads
must finish before leaving, but server jobs continue. Playlist edits publish on
save; removing an entry does not delete its recording.

The public layout has a minimum width of 375px. The homepage fits the viewport height. At 1200px and above it shows the full desk.
Smaller screens show the introduction. The desk lamp and its lighting control are available at every homepage width. The guestbook lives on the wide desk display. The public shell
keeps a single audio player across navigation, including sign-in. Selecting the
previous or next track starts it from the beginning. Its controls
appear on the desk on wide homepages and in the header elsewhere. The header
uses an outlined record icon with a waveform during playback. Hover or activate
the icon to open the controls. Dashboard pages
have their own shell.

On the public desk, only the posts and thoughts links show object labels. The
front note sheet and coffee cup move on hover, respecting reduced-motion settings.
Stats and Guestbook load when opened. The browser reads stats and guestbook
pages through Next.js. Same-origin JSON requests to `/api/desk/visit`,
`/api/desk/like`, and `/api/desk/guestbook` trigger fixed server operations.
The routes accept up to 8 KiB per write. Preserve the browser-facing host and
protocol when proxying requests.

Files and BlockNote use signed TUS uploads to the public `files` bucket. The
browser sends 6 MiB chunks directly to Storage. Each file has a unique path and
a 50 MiB limit. Both entry points enable validation and image compression as
ordered extensions before signing. JPEG, PNG, and WebP images are converted to
WebP (1920px maximum, 2 MB target). Other bytes are preserved.

Use **Upload files** on the Files page to select one or more files. Up to three
tasks run at once. A compact notification in the upper right shows progress
and offers pause, resume, cancel, and retry controls. Hover over the percentage
for transfer details or expand **File details** to manage individual files.
Files rejected during validation show a reason without a retry button.
Keep the page open to retain the queue and resumable sessions. Leaving the page
or reloading discards them. A failed transfer can resume at the offset confirmed
by Storage. If the session or signature expires, retry starts a new upload after
checking whether the previous file was saved. Cancellation attempts to remove
the temporary session. Unreachable sessions expire in Storage.

File URLs remain public when used by hidden content. Deleting content retains
files; deleting files breaks
references. The Files dashboard lazy-loads image thumbnails and shows an animated
placeholder until each image is ready. Reduced-motion settings keep the placeholder
static. `/dashboard/images` redirects to Files.

## Database

Tables are `posts`, `thoughts`, and `configs`. Anonymous content reads expose only
published rows; configs are private and constrained RPCs expose desk data.
Dashboard access requires the admin session; privileged I/O stays on the server.
`list_post_summaries` returns published IDs, timestamps, titles, character
counts, and excerpts for the archive, RSS, and sitemap. It uses
`site_internal.document_text` to derive text from stored blocks at query time.
Keep `site_internal` outside the schemas exposed by the Data API.
`desk.configuration` stores item IDs, unique types, names, and content config.
Missing items and empty playlists stay absent; null uses source defaults.
Composition and appearance belong to public components. Guestbook entries,
including optional email addresses, are immediately public; moderate them at
`/dashboard/guestbook`.

Maintain numbered schemas in `supabase/schemas`: tables/indexes in `02_tables.sql`,
required records/buckets in `03_defaults.sql`, RPCs/grants in `04_rpc.sql`, and
security in `05_security.sql`. Demo fixtures are in `supabase/seed.sql`. The CLI
loads both as seeds; there is no migration history. For disposable local data:

```bash
bunx supabase db reset --local
bun run supabase:types
```

Reset deletes data; `--no-seed` skips application schemas and fixtures.
`supabase:setup` does not apply schema changes. `bunx supabase stop` preserves data.
Fixtures use stable IDs and `ON CONFLICT DO NOTHING` to preserve edits.
Regenerate types from maintained schemas; if local legacy objects remain, use an
isolated database and `bunx supabase gen types --db-url <connection> --schema public`.

Existing installations may retain the retired `events` table; it is not deleted.
Apply current `04_rpc.sql` definitions and remove `calendar` items from
`desk.configuration` before deployment.

### Upgrade Existing Data

To remove obsolete layout/appearance fields and stored titles, and migrate the old
audio table to configs, first run the read-only preflight:

```bash
bun scripts/simplify-database.ts
```

Pause management writes and finish active imports. For the homepage-only cleanup,
deploy the compatible application first, apply cleanup, then reopen management.
If title/audio migration is also needed, keep the application paused until the
matching schema is ready; the old application cannot write after those removals.

```bash
bun scripts/simplify-database.ts --apply
bun run supabase:types
```

Defaults are container `supabase_db_personal-site` and database `postgres`;
override with `SUPABASE_DB_CONTAINER` / `SUPABASE_DB_NAME`. For hosted PostgreSQL,
privately set `DATABASE_URL` and install server-compatible `psql` and `pg_dump`.

Apply saves a full `database.dump` and `before.json` outside Git under
`~/backups/personal-site/schema-simplification-<timestamp>/` (override with
`MIGRATION_BACKUP_DIR`). Preflight rejects conflicting titles/configs, active jobs,
invalid content, and duplicate types; changed data aborts the locked transaction.
The transaction normalizes config JSON, verifies copied audio fields, replaces
RPCs, and removes obsolete structures. It preserves content, IDs, names, playlist
order, empty playlists, and null defaults. Repeating it is a no-op; Storage bytes
are untouched.

Verify counts, titles, Homepage saves, playlists, and imports afterward. To recover,
restore the dump into an isolated database with `pg_restore`, pair it with the
previous application revision, and reconcile newer writes before switching.
Layout-dependent rollbacks also need the matching configuration snapshot. Dumps
contain Storage metadata, not bytes: preserve buckets and earlier conversion
backups at `~/backups/personal-site/2026-09-13-production-migration/` until retired.

## Audio Imports

Uploads and public HTTP(S) imports support at most 50 MiB and 15 minutes.
After dashboard authorization, the browser uploads audio directly to Storage
with a signed PUT URL and requests processing through Next.js.
Each private `audio.asset.<id>` config owns its metadata and processing state,
separate from the desk draft. Service-role `update_audio_asset` atomically merges
updates only for the matching `run_id`; `read_desk_audio` exposes selected, ready
recordings in playlist order with the saved title and artist. Apply the current
`04_rpc.sql` before deploying this reader. The public shell streams playback
independently of page content. Desk saves invalidate public audio selection. Reopen the library to
select completed recordings or retry expired/failed jobs; spectrum failure retains
playable audio.

Built-in recordings are the original 16-second “A quiet morning” and
“Miku feat. Hatsune Miku” by Anamanaguchi from the
[artist's track page](https://anamanaguchi.bandcamp.com/track/miku-feat-hatsune-miku).
Audio, precomputed spectra, and non-lyrical VTT descriptions live in `public/audio`;
six exact `/redesign/` rewrites preserve saved URLs. Regenerate the original with
`bun scripts/generate-audio.ts` and spectra with `bun run audio:analyze`
(requires FFmpeg or macOS `afconvert`). Playback uses precomputed spectra.

## Deployment

When upgrading from browser-side Supabase access, rename
`NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` to `SUPABASE_URL`
and `SUPABASE_ANON_KEY` in both build and runtime environments. Keep
`SUPABASE_SERVICE_ROLE_KEY` and `ADMIN_TOKEN` on the server. Coordinate the
application rollout with applying [04_rpc.sql](./supabase/schemas/04_rpc.sql)
before the build. Reload the API schema with `NOTIFY pgrst, 'reload schema';`.
The new build needs the summary RPC, and older clients lose direct write access
to likes, visits, and guestbook submissions as soon as the grants change.

Provision maintained schemas before building against hosted Supabase; homepage
prerendering needs desk/audio RPCs. Use the upgrade procedure for existing data.
Configure environment variables, deploy the matching application, and verify an
article, file upload, URL audio import, and spectrum-only retry on the host.

Audio runs in a Node.js Vercel Function with Fluid compute and `maxDuration = 300`.
Install dependencies on the target OS; Next.js traces `ffmpeg-static` for
`/api/admin/audio/import`. Check binary execution and bundle size on the host;
macOS decoding does not validate Linux deployment. Interrupted background jobs
require manual retry; processing is not a durable queue.

Keep the `jsdom` 26.1.0 override for Lambda's disabled `require(esm)` support and
the BlockNote DOM-origin patch so toggle content can render without opaque-origin
storage errors. Remove them only after restricted native Node tests and a
production article render pass with upstream replacements; Bun alone cannot
verify the module-loading constraint.

## License

Code is [GPL-3.0-only](./LICENSE); BlockNote multi-column uses its GPL-3.0 option.
Dependencies and media retain their licenses; posts, photographs, and other
authored content are outside the software license. Corresponding source:
[miku00ee00/personal-site](https://github.com/miku00ee00/personal-site).
