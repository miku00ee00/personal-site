# Personal Site

An English-language personal site and single-owner CMS built with Next.js 16,
React 19, BlockNote, StyleX, PostgreSQL, Drizzle, S3-compatible storage and Bun.

## Documentation

- [README.md](./README.md) covers [local setup](#getting-started), [development](#development),
  [request flow](#request-flow), [publishing](#publishing), [configuration](#configuration), [database](#database),
  [storage](#object-storage), [audio](#audio-imports) and [deployment](#deployment).
- [AGENTS.md](./AGENTS.md) describes the architecture, coding conventions and verification rules.
- [todo.md](./todo.md) tracks cleanup tasks and verification.

## Getting started

Run this from the repository root with Docker Compose installed.

```sh
docker compose up -d
```

Open [localhost:3000](http://localhost:3000) once Next.js is ready. Compose
installs dependencies, uploads missing built-in audio to S3 and applies the
schema. A new database starts with one post and one thought. Follow progress with `docker compose logs -f web`.
Source edits reload automatically. Use `docker compose stop` to stop the stack
and the same startup command to resume it with your data intact.

Compose uses [local defaults](./.env.example) for PostgreSQL on port 5432 and
SeaweedFS on port 8333. All three ports bind to loopback. The web container
shares the storage container's network so both the server and the browser reach
the same S3 endpoint at `http://127.0.0.1:8333`. Only
[dashboard sign-in](http://localhost:3000/auth) needs a private `ADMIN_TOKEN`.
Set it in `.env.development` and run `docker compose restart web`.

## Development

Run Bun commands inside the running container with `docker compose exec web`,
for example `docker compose exec web bun run test`. For host development, use
the [pinned Bun version](./package.json) and Node.js 20.9+, install dependencies
with `bun install --frozen-lockfile` and stop the web container with
`docker compose stop web`. Use port 3001 for the host server because the storage
container keeps port 3000 reserved for the Compose web service.

| Task                                     | Command                                                       |
| ---------------------------------------- | ------------------------------------------------------------- |
| Run the development server on the host   | `bun --env-file=.env.example run dev --port 3001`             |
| Format or lint selected files            | `bun run fmt:fix -- <paths>` or `bun run lint:fix -- <paths>` |
| Check formatting, lint, types and docs   | `bun run check`                                               |
| Check the documentation index and links  | `bun run check-doc`                                           |
| Run unit tests                           | `bun run test`                                                |
| Build and serve with deployment settings | `bun run build` then `bun run start`                          |

To run a production build against local services, supply the development settings
to both commands.

```sh
bun --env-file=.env.example run build
bun --env-file=.env.example run start --port 3001
```

### Verification

Run `bun run check`, `bun run test` and `git diff --check` before committing.
GitHub Actions runs the same code, documentation and unit checks.
List every Markdown file directly under [Documentation](#documentation).

Build after runtime, routing or cache changes. Exercise affected flows in a
browser, including access control, saves, uploads and narrow layouts.

## Request flow

| Caller                    | Entry point                                                          | Responsibility                                                                                                              |
| ------------------------- | -------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| Server Components         | Server services                                                      | Read published content and the playlist, or authenticate and load dashboard data. No internal HTTP requests.                |
| Public site               | [Site layout](<./src/app/(site)/layout.tsx>)                         | Count visits after the response.                                                                                            |
| Visitor controls          | [Desk Server Functions](./src/lib/server/actions/visitor.actions.ts) | `getStatistics`, `like`, `readGuestbook` and `submitGuestbook`.                                                             |
| Dashboard and sign-in     | [Server Actions](./src/lib/server/actions)                           | Sign in or out, open and edit content, fetch link previews, save the homepage, delete notes, manage files and import audio. |
| Browser                   | S3                                                                   | Upload with a signed conditional PUT. Use public URLs for all file downloads and media playback.                            |
| Feed readers and crawlers | `/rss.xml`, `/llms.txt`, `/sitemap.xml`, `/robots.txt`               | Fetch public documents without loading the site UI.                                                                         |

The site layout counts each request-time render of its visit counter, including
on `/system`. The [sign-in page](./src/app/auth/page.tsx) and dashboard have
separate root layouts and do not count visits. Navigations that reuse the
site layout do not add visits. The counter runs inside its own
Suspense boundary so the rest of the layout can be prerendered.
The `site.statistics` view returns published post
and thought counts, public guestbook size, likes and visits. Both counters
remain in `site.configs`.

Visitor Server Functions check page numbers and guestbook fields. New notes
appear immediately. Previously hidden notes stay private. The guestbook
accepts up to ten notes per minute across all visitors.

Admin actions verify the session before processing input. The homepage editor
awaits [importAudio](./src/lib/server/actions/audio.actions.ts) and refreshes
the server-rendered audio library once the import completes.

Link previews send the target URL to Microlink. URL imports fetch the supplied
audio on the server. PlantUML previews send the encoded diagram source to
`www.plantuml.com`.

## Publishing

- **Posts and Thoughts** start hidden. Save manually. Show publishes immediately,
  even for a future date. The first top-level heading supplies the title, with a
  500-character limit. Thoughts may omit it. Published code uses the full Shiki
  language set. Languages outside the editor's web preset appear as plain text
  while editing.
- **Homepage** saves the whole form, including the playlist. Discard restores the
  saved state. Unsaved drafts live in the current page. Removing a track keeps its
  recording. The full desk appears at 1200px and wider.
- **Guestbook** entries and optional email addresses are public immediately.
  Delete them at `/dashboard/guestbook`.
- **Files** opens the S3 bucket at its root. Browse folders, create a folder
  or upload to the current folder. The editor uploads to `files/`. Anyone with
  a file URL can read it. Deleting an object can break embedded
  content or recordings. Hiding a post leaves its files public.

## Configuration

Keep secrets out of Git. Use unique credentials on hosted services. Restart the
app after changes and rebuild for changes to public settings.

The [server environment module](./src/lib/server/env.schema.ts) validates
all required server settings when the app or audio sync script loads.
Database commands validate only their own settings. The
[public environment module](./src/lib/client/env.schema.ts) reads only
`NEXT_PUBLIC_` settings for use in both browser code and server rendering.

| Setting                                           | Purpose                                                                      |
| ------------------------------------------------- | ---------------------------------------------------------------------------- |
| `ADMIN_TOKEN`                                     | Empty disables sign-in. Sessions last seven days. Rotation invalidates them. |
| `DATABASE_URL`                                    | Server connection to PostgreSQL.                                             |
| `DATABASE_MIGRATION_URL`                          | Optional direct connection for schema changes when runtime uses a pooler.    |
| `S3_ENDPOINT`, `S3_REGION`, `S3_FORCE_PATH_STYLE` | Both server and browser must reach the same S3 API host and path.            |
| `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY`        | Server credentials for the shared bucket.                                    |
| `S3_BUCKET`, `S3_PUBLIC_URL`                      | Bucket name and public root. The app appends the encoded object key.         |
| `NEXT_PUBLIC_APP_TIMEZONE`                        | Display and editor timezone. Defaults to `America/New_York`.                 |

## Database

The app uses a shared [Drizzle instance](./src/lib/server/db/db.instance.ts).
The seed script uses the same [factory](./src/lib/server/db/db.factory.ts)
with a single connection and closes it on exit.

Edit [tables](./src/lib/server/db/db.table.ts) or
[views](./src/lib/server/db/db.view.ts), then run
`bun run db:push` against the intended database before building. Review Drizzle's
proposed changes and back up data before destructive updates. Drizzle compares
the TypeScript schema with the live database. Finish outstanding uploads before
removing the old `site.files` table. S3 objects keep their keys.

For a new database, run `bun run db:reset --if-empty` after the schema push.
Compose does this automatically. It skips initialization if any site table
contains data.

**Both commands below erase all posts, thoughts and configuration in
`DATABASE_URL` before inserting the selected dataset.** The [seed script](./scripts/seed.ts)
runs in one transaction and leaves S3 untouched. Use a disposable database for tests.

| Local command                              | Contents after the reset                                                                                                                     |
| ------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------- |
| `docker compose exec web bun run db:reset` | One welcome post, one thought, zero counters, an empty guestbook and two built-in tracks                                                     |
| `docker compose exec web bun run db:seed`  | The welcome entries plus 36 posts and 36 thoughts including drafts, 60 guestbook entries, sample counters, homepage settings and both tracks |

Restart the web server to refresh cached pages after a reset. Existing objects
remain visible in the file browser. With Compose, a fresh bucket contains only
the built-in recordings under `audio/`.

Keep the `site` schema private. Use a dedicated server role that owns its tables.
The owner bypasses row-level security. Public content comes from
`published_posts` and `published_thoughts`. The `configs` table stores homepage
content, recordings, counters and guestbook entries.

## Object storage

Compose creates a local bucket with public read access to every object.
On a host, use a dedicated bucket and configure `S3_PUBLIC_URL` to serve all
object keys without authentication, including files at the bucket root.
Review existing objects before enabling public reads. Keep bucket listing,
writes and deletion restricted to the administrator.

Upload URLs expire after 15 minutes. Allow the site origin, PUT, GET, HEAD
and requested headers (including `Content-Type` and `If-None-Match`) in CORS.

Files and BlockNote use the storage provider's upload limits.
JPEG, PNG and WebP images are converted
to WebP with a 1920px maximum dimension and 2 MB target. The server signs a
unique key in the selected folder. The browser uploads directly with
`If-None-Match: *` to prevent overwriting an existing object. All files
are accessible immediately after upload, even if the draft is discarded.
Check the folder before retrying an interrupted transfer. Selecting the file
again creates a new key.

## Audio imports

Choose an MP3, M4A, WAV or FLAC file or enter a direct HTTP(S) audio URL.
The limit is 50 MiB and 15 minutes. Local files use the same signed upload
as Files, under `audio/`. The server downloads the source from its URL in
both cases. It must be able to reach `S3_PUBLIC_URL`. Other sources and
redirects must use public addresses and standard HTTP(S) ports.

Keep the editor open until the import finishes. The server generates the MP3
and spectrum, stores both in S3 and then inserts a ready recording. Add it to
the playlist and save the homepage to publish it. If processing fails, correct
the source and import it again. The original upload remains available in Files.
The library skips unfinished records from older versions.

The [two built-in recordings](./storage/audio) are bootstrap files for S3.
They include the original 16-second “A quiet morning” and
[“Miku feat. Hatsune Miku” by Anamanaguchi](https://anamanaguchi.bandcamp.com/track/miku-feat-hatsune-miku).
Compose runs `bun run storage:audio` at startup. On a host, run it once with
the full server environment before building. It uploads missing objects only.
The player loads `audio/<id>/track.*`, `spectrum.bin` and `description.vtt`
from `S3_PUBLIC_URL`. The database stores paths relative to `audio/`.

<details>
<summary>Upgrade an existing database with local audio URLs</summary>

After syncing the objects, run this once before restarting the app. It updates
only the two built-in recordings with old local URLs. Check any custom legacy
records that only have URLs and set their S3 paths before upgrading.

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

## Deployment

- Configure the database and bucket before building. Provide server settings at
  build time for prerendering and at runtime. Use HTTPS and preserve the
  browser-facing host and protocol through proxies.
- Install dependencies on the target OS. The `/dashboard/home` page sets
  `maxDuration = 300` for audio processing. Verify that the traced `ffmpeg-static`
  binary runs on the host and fits the bundle limit. Allow long import requests
  through the reverse proxy.
- Keep the `jsdom` override and [BlockNote patch](./patches) until replacements
  pass the restricted Node tests and a production article render. These cover
  Lambda module loading and DOM storage for toggle blocks.
- Check an article, signed PUT, overwrite prevention, folder navigation, pagination,
  download, deletion, range reads, URL audio import and spectrum playback on the host.

## License

[GPL-3.0-only](./LICENSE) covers the code. BlockNote multi-column uses its
GPL-3.0 option. Dependencies and media retain their licenses. Authored posts
and photographs are excluded. See the [corresponding source](https://github.com/miku00ee00/personal-site).
