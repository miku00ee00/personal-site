# Operations

## Configuration

Fail fast on missing [settings](../apps/web/src/modules/env/env.schema.ts) used by each command.
Keep secrets out of Git and replace local credentials in production.

- Rotating `AUTH_TOKEN` invalidates [seven-day sessions](../apps/web/src/services/auth/session.service.ts) but leaves the passkey active.
  Development logs can include the sign-in token. Use a local token and redact logs.
- Rebuild after changing `NEXT_PUBLIC_APP_TIMEZONE`.
- `db:push` needs a direct `DATABASE_MIGRATION_URL` to the same database as `DATABASE_URL`.
- [Audio sync](../scripts/sync-audio.ts) loads all [server settings](../apps/web/src/modules/env/env.node.ts).
  In production, both server and browser must reach `S3_PUBLIC_URL`.

## Host development

[Getting started](../README.md#getting-started) requires Docker Compose and
just. The [tasks](../just/compose.just) use the Git common directory to identify
[shared services](../compose.infra.yaml) and the absolute checkout path for
[Web](../compose.yaml), its volumes and a 12-character data ID. Keep these
paths stable. Before deleting a worktree, use `just uninstall` to remove its data.

- [Startup](../scripts/local/manage.sh) creates `.env.development` from
  [.env.example](../.env.example) when missing. Compose supplies local endpoints.
  Each worktree keeps its generated database and S3 secrets in `.env.credentials`.
- The [image](../Dockerfile) includes Node.js 24, the pnpm version from
  [package.json](../package.json), Rust and browser tools. `just up` installs
  locked dependencies and generates editor languages. Run `just install`
  after changing dependencies in a running checkout.
- `just build` uses a temporary container and writes to the checkout's Next.js
  volume. `just start` rebuilds missing previews and refreshes them after seeding.
  After source edits, run `just build && just start`. Use `just up` for Fast Refresh.
- [Web startup](../scripts/local/web.sh) applies the schema and loads
  [sample data](#sample-data) only on a fresh database. For later schema
  changes review the target and run `just db-push` explicitly.
- `just logs` follows Next.js. Use `just logs postgres`, `just logs storage` or
  `just logs caddy` for shared services. Ctrl+C stops following logs.
- `just down` removes this Web container. After confirmation, `just uninstall`
  also removes its database, login, bucket, S3 identity, development image
  and five build and dependency volumes. The last checkout to stop releases
  shared containers and keeps their volumes, including the local CA.

### Local domains

Web saves its random DNS label in `.env.id`. Set `DEV_ID=infra` in
`.env.development` or run `DEV_ID=infra just up` for one launch.
Changing the label changes the passkey domain and the bucket's allowed
browser origin. Database names and public file URLs stay stable.

| Service    | Example address                                                          |
| ---------- | ------------------------------------------------------------------------ |
| Web        | `https://infra.web.localhost`                                            |
| S3 bucket  | `https://objects.s3.localhost/site-0123456789ab`                         |
| PostgreSQL | `postgresql://site_0123456789ab@db.postgres.localhost/site_0123456789ab` |

Linked worktrees share a [Caddy image with caddy-l4](../Dockerfile.proxy) on
loopback ports 80, 443 and 5432. The [proxy](../Caddyfile) redirects HTTP to
HTTPS and terminates TLS. Containers use private service addresses without TLS.

#### Trust the local CA

`just up` and `just start` export only the public root to `dev-proxy-ca.pem`.
Run [`just trust`](../scripts/proxy-trust.sh) once per machine. It grants TLS
trust to certificates issued by this CA. Run `just untrust` to remove it
before replacing the CA. Never share the certificate volume or its private keys.

- macOS uses the login keychain. WSL 2 uses the Windows current user's
  root store through `powershell.exe`.
- Debian, Ubuntu and Fedora use the system store via `sudo`. For existing
  Chromium and Firefox profiles, install `libnss3-tools` or `nss-tools` first.
- For other browsers or platforms, import the PEM on the browser host.
  Restart the browser if needed. CLI clients can use the PEM directly, e.g.
  `curl --cacert dev-proxy-ca.pem https://infra.web.localhost/auth`.

#### Service connections

Use the complete URI from `just status` with a PostgreSQL client that sends
TLS SNI. Run `psql` from the worktree root so `sslrootcert` resolves, or supply
an absolute PEM path. The URI uses `hostaddr=127.0.0.1` to bypass DNS and
keeps the hostname for routing and `sslmode=verify-full` verification.
Use `SITE_DB_PASSWORD` from `.env.credentials` when prompted. Each
[login](../scripts/local/database.sql) owns its namesake database. TCP
connections require matching login and database names.

For S3, use the bucket name as the access key and `SITE_STORAGE_SECRET`
from `.env.credentials` as the secret. Use path-style addressing and
`us-east-1`. [Bucket setup](../scripts/local/bucket.sh) restricts listing and
writes to that identity. Object URLs are public. Compose uses `S3_ENDPOINT`
for internal requests and `S3_PRESIGN_ENDPOINT` to sign browser uploads.

To check isolation, open `/auth` in two worktrees, run `just down` in one
and reload the other. The homepage and terminal count visits.

### Local latency

Both delays default to zero. Set them on the local server command to keep
database delays out of builds and deployments. Use a production build to test
automatic prefetching, which is disabled during development.

```sh
just build
NEXT_DELAY_MS=150 DB_DELAY_MS=500 just start
```

- [`NEXT_DELAY_MS`](../apps/web/src/proxy.ts) delays page and RSC requests on
  `*.web.localhost`, `localhost` and `127.0.0.1`. Look for `next-delay` in Network → Timing.
- [`DB_DELAY_MS`](../apps/web/src/modules/db/db.factory.ts) adds one wait per
  query or batch and logs it as `[db]`. Cached reads skip the wait.

### Performance analysis

Run `just analyze` to inspect production bundles at [localhost:4000](http://localhost:4000).
Use `--port 4100` to change the viewer port or `--output` to save the report
in `apps/web/.next/diagnostics/analyze/` on the Next.js volume without serving it.

Run `just build && just start` for a production preview. Lighthouse runs in
the web container, so use its internal port 3000.
For example, `just lighthouse http://localhost:3000/posts --preset=desktop`
writes `apps/web/lighthouse.html` to the checkout. Run
`just up` to return to development.

## Vercel metrics

Enable Web Analytics and Speed Insights in the Vercel project. The server
only renders the scripts when `VERCEL=1`. Both
[integrations](../apps/web/src/components/vercel-analytics.component.tsx)
exclude `/dashboard` and its descendants. The embedded terminal uses the
parent page's metrics.

## Public pages

Each [public page](<../apps/web/src/app/(site)/(public)/>) sets `instant = false`
to skip instant navigation validation for its segment. Streaming stays enabled.
In production, [PublicLink](<../apps/web/src/app/(site)/(public)/_components/layout/public-link.component.tsx>)
uses automatic prefetching. In `/posts`, hover or focus a link to an uncached
post. Check that only the shell loads and the article request starts on
activation as the curtain rises.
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

In a local production preview, show and hide a test post in the dashboard.
After each change, reload as a signed-out visitor. Compare the list count and
JSON-LD with RSS and the post URLs in the sitemap. Check the article title,
canonical URL and publication date while visible, then confirm the hidden
article is unavailable. Repeat the count check for thoughts.

### Public weather and appearance

The [public layout](<../apps/web/src/app/(site)/(public)/layout.client.tsx>) shares one
weather scene across pages.
Hover over the theme button, tap it on touchscreens or press Down Arrow to
adjust the color scheme, scene, intensity and speed. A mouse click cycles
System, Light and Dark. Weather effects use the active color scheme and leave
the site palette unchanged. The palette icon shows the scene and light or dark mode.
The browser remembers these preferences. Select Off to hide effects.
Drag a slider to preview changes. Double-click it or press Delete while
focused to restore its default.
Set Speed to Still to pause the scene.

On Vercel, the [getWeather action](<../apps/web/src/app/(site)/(public)/_actions/weather.actions.ts>)
rounds [platform coordinates](https://vercel.com/docs/headers/request-headers#x-vercel-ip-latitude)
to a 0.25° grid before querying [Open-Meteo](https://open-meteo.com/en/docs).
Keep `VERCEL` unset on other hosts. No visitor IP, cookies or city go to the provider.
The [free API](https://open-meteo.com/en/terms) is rate-limited and for non-commercial use.
Keep the [attribution](https://open-meteo.com/en/licence) in the appearance panel
when Auto uses live data.

The action accepts no coordinates from the client. Server cache entries
revalidate after 15 minutes per grid cell or one minute for failed lookups.
Missing location, provider errors and readings 45 minutes old
disable automatic effects. Manual scenes stay available.
Proxies can shift the estimated area.

In development, each full page load picks a random local sample. To preview
snow, append `/?weather=snow` to the site URL printed by `just up`. Replace
`snow` with `rain`, `storm`, `cloudy`, `fog`, `clear`, `night` or `fallback`.
These samples skip location and weather requests. Production ignores the parameter.

## Wasm builds

Web development and deployment use the prebuilt [wc](../packages/wc-wasm/pkg/)
and [snake](../packages/snake-wasm/pkg/) packages.
Turbopack emits the binary as a hashed asset with a one-year production cache.
In a fresh terminal, `wc`, `wc --help` and `man wc` show the same manual without
loading Wasm. Run `wc -l help.txt` twice and check for a single successful
`.wasm` request. Run `bird` to load Hungry Bird from a separate binary.
The `snake` alias still works.

The default board is 16×12. Use `bird 24x16` or `bird 24 16` to set the
width (8–32) and height (6–20). Each cookie adds one square to the scarf.
Avoid the scarf. Edges wrap. Press M to toggle autoplay without interrupting
the current game. Arrow keys and WASD steer only in manual mode.
Space pauses, R restarts and Ctrl+C exits.
In Tree, select `bird` to play and press Esc to return.

On the homepage, try `bird --auto --speed 128 8x6` for a quick win.
The terminal clears and types “I'm still hungry...” before the bird
[breaks out](<../apps/web/src/app/(site)/(public)/_components/bird-ending/ending.browser.ts>),
eats the desk and settles into its nest on `/404`. Press Esc or tap to cancel.
On phones, the ending continues when the browser toolbar changes height.
Screensaver wins also trigger the ending. Reading pages and standalone
terminals stay in the game.

Speed starts at 1× and ranges from 0.5× to 128×. Set it with `--speed N`
or adjust it with `+` and `-`. Switching modes preserves speed and pause state.

To embed the game, render [`<BirdGame auto controls={false} />`](../apps/web/src/components/bird/bird-game.component.tsx).
For a plain canvas, call [`await createBirdGame(canvas, { auto: true })`](../apps/web/src/components/bird/bird-game.browser.ts)
and call `game.destroy()` on removal. Each board suspends while hidden or offscreen.
Both accept a partial [palette](../apps/web/src/components/bird/palette.const.ts),
e.g. `palette: { background: "#141414", scarf: "#8ae234" }`. Change the prop
or call `game.setPalette(palette)` to recolor a running game.
The optional `onWin` callback fires once per completed board.

The image includes the Wasm target. The [Cargo alias](../.cargo/config.toml)
runs the [xtask](../packages/xtask/src/main.rs) with the bindings library in
`Cargo.lock`. No separate CLI is needed.

- `just wasm snake` or `just wasm wc` rebuilds one module. Run `just wasm` to
  refresh all packages after workspace manifest, lockfile or xtask changes.
- Commit each updated `pkg/` with its sources. `cargo wasm --check` compares the
  recorded checksum with the sources, manifests, xtask and generated files.
  It runs in `just check rust` without rebuilding Wasm.

## Build configuration

- [Next.js](../apps/web/next.config.mts) resolves and traces dependencies from
  the workspace root. Build output lives in `apps/web/.next/`.
- [Site](<../apps/web/src/app/(site)/layout.tsx>) and [terminal](../apps/web/src/app/terminal/layout.tsx)
  own separate root layouts, components and StyleX entry points. Use `#site/*`,
  `#dashboard/*` and `#terminal/*` for private folders. Keep UI out of `#modules/*`.
  The shared [public services](../apps/web/src/components/public-services.component.tsx)
  handle visit counting and audio playback without rendering controls.
- The Web build generates the [Shiki language list](../scripts/generate-code-languages.mts)
  so deployments can use a plain pnpm install without just.
- Turbopack uses the experimental Rust React Compiler. Its StyleX loader and
  the PostCSS plugins share [compiler options](../apps/web/next.config.mts).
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
  supports hosts without `require(esm)`. The [pnpm patch](../patches) enables DOM storage.

## Database

Keep `site` private with a dedicated table owner. Review [tables](../apps/web/src/modules/db/db.table.ts)
and [views](../apps/web/src/modules/db/db.view.ts) and back up data before schema changes.
Pause writes during schema changes. Public queries filter by `status = 'show'`.

When the columns of `site.statistics` change, `db:push` can skip the existing
view. Stop the app, run `DROP VIEW IF EXISTS site.statistics;` as the owner,
then run `just db-push` to recreate it. Verify the columns and restore any custom
grants before restarting.

Use the [seed script](../scripts/seed.ts) as a reference for imports. Direct SQL
writes bypass document and visibility validation.

### Sample data

The [seed script](../scripts/seed.ts) validates [content](../scripts/seed/content.ts)
and uploads missing media before inserting documents. Both datasets start
without a passkey. Counts below include hidden entries.

| First start         | Posts | Thoughts | Recordings | Other files |
| ------------------- | ----: | -------: | ---------: | ----------: |
| `just up` (dev)     |    12 |       20 |          3 |          31 |
| `SEED=init just up` |     4 |        6 |          2 |           0 |
| `SEED=none just up` |     0 |        0 |          0 |           0 |

- `init` includes welcome entries, site defaults, zero counters and built-in audio.
- `dev` adds drafts, tied dates, multilingual content, a long article, rich
  blocks, sample profile links and populated counters. The [media](../scripts/seed/media.ts)
  include a sound check without captions and two pages in `samples/`.
- `just seed init` or `just seed dev` fills missing IDs, configuration keys
  and objects. Use it to retry an interrupted import. Existing values win.
- **`just reset init` and `just reset dev` erase the entire local database
  and bucket, including passkeys and uploads, after confirmation.** Both
  seed and reset work with Web stopped and restart an active server.
- `just db-push` alone creates the schema without loading data. On an
  existing site use `just storage-audio` for only the built-in tracks.

### Moving existing local data

Before switching from separate PostgreSQL and SeaweedFS containers, pause
writes, dump the `site` schema with `pg_dump --data-only --no-owner --no-acl`
and copy the bucket. Stop the old checkout without removing volumes.
Run `just db-push`, restore as the owner shown by `just status` and copy
the objects into the new bucket. Update stored absolute URLs and verify
row counts, file links and playback before removing old backups.

### Image dimensions

The editor saves intrinsic image sizes for posts and thoughts. It waits up to
three seconds for pending embeds. Unmeasured images use a 4:3 frame.
Resave a document to update images replaced at the same URL.

Run `just backfill-images` to [check missing sizes](../scripts/backfill-images.ts).
This downloads referenced images, including those in drafts. Add `--refresh`
to remeasure all images. After a backup, add `--apply` to write changes.
For a deployed database, run `pnpm exec tsx --conditions=react-server scripts/backfill-images.ts --apply`
with the target environment. Retry failed downloads or concurrent edits.
Rebuild or invalidate `thoughts`, `posts` and affected `post(id)` cache tags.

## Publishing and privacy

- Site content caches have no time-based revalidation or expiry. Writes invalidate
  [cache tags](../apps/web/src/modules/cache.ts). Out-of-band
  database changes need a matching cache purge. Rendered documents use their content as the cache key.
- **Show** publishes immediately, even with a future date.
- Visit counts skip requests with `Sec-Fetch-Dest: iframe` or `frame`.
  The header’s Terminal button opens the [terminal](../apps/web/src/app/terminal/layout.tsx)
  over the current page. On phones it sits beside Menu. Starting a session
  from the header keeps program changes out of the page URL.
  In desk mode (`?embed=1`), the parent handles visits, playback and
  [URL fragments](../apps/web/src/modules/routes/terminal/location.helper.ts).
  Standalone links use program paths such as `/terminal/tree?open=posts,thoughts`
  and `/terminal/less/README.md`. Desk links use the same program paths
  after the hash, such as `/#/less/README.md`.
  [File links](../apps/web/src/app/terminal/tree/_components/renders/row.component.tsx)
  prefetch shells automatically. Opening a file or returning to its launcher
  starts a full prefetch of the destination alongside navigation.
  In production, open a post from `/terminal`, close it and repeat.
  The first return can fetch `tree?open=posts`. Subsequent visits should reuse
  the route data. Clicking before the shell loads can cause duplicate requests.
  Expect new requests during development, which skips prefetching.
- After 60 idle seconds in Tree or at a Bash prompt, the small desk terminal
  shows Hungry Bird. The first interaction wakes it without changing the session.
  The desk power button closes the terminal and clears its URL fragment.
  Start it again to open a fresh Tree.
- Press `:` for the shell and Tab to complete names. Use `help` or `?` to list
  commands. `man <command>` and `<command> --help` show the same manual.
  The shell reserves `--help` only as the sole argument.
- Run `login` (user `admin`) or
  `login --passkey` to use the same session as the dashboard. Enter the token
  only at the hidden prompt. `logout` signs out of the site. Signing in or out
  reloads the terminal, keeping the current directory but clearing shell history.
- Tree and `ls` always list the virtual `.env` and local `.nestrc` files.
  The virtual environment contains only public site data.
- In Tree, click `repository.url` or select it and press Enter to open the
  site repository in a new tab. Run `cat repository.url` to print the URL.
- The [directory](../apps/web/src/app/terminal/_helpers/filesystem.helper.ts) links files to
  Less or Vim. The first matching [renderer](../apps/web/src/app/terminal/tree/_components/renders/index.tsx)
  controls the row. The `->` link opens the site URL, including from the desk.
- `wc [-lwmc] <file>` passes the same text as `cat` to Rust in the browser.
  The default counts newlines, whitespace-separated words and UTF-8 bytes.
  Use `-m` for Unicode scalar values.
- `cat`, `wc`, `less` and `vim` share a [document cache](../apps/web/src/app/terminal/_services/document.service.ts).
  Invalidate `post(id)` or `thoughts` after out-of-band edits.
  [Public files](../apps/web/src/app/terminal/_services/file.service.ts) load on the server.
  Use `vim .nestrc` to edit preferences stored in the browser.
- The terminal uses internal Next.js serializers for `robots.txt` and `sitemap.xml`.
  After upgrading Next.js, compare both files with their public responses.
- The [directory](../apps/web/src/app/terminal/_services/directory.service.ts) and
  [Bash index](../apps/web/src/app/terminal/bash/page.tsx) revalidate after 10 minutes.
  Tree and Bash share one [counter refresh](../apps/web/src/app/terminal/_atoms/counters.atom.ts)
  per minute while mounted. Tree animates changes. Likes save independently.
  Catch-up hearts never write likes.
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
2. Use Node.js 24 and pnpm 12 on the target OS. Install dependencies, [apply the schema](#database)
   and sync [built-in tracks](../apps/web/storage/audio) using the commands below.
3. Supply settings at build time and runtime. From the repository root, use
   `pnpm --dir apps/web run build`. With `apps/web` as the working directory,
   use `pnpm run build`.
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
Keep raw configuration on the server. Authentication returns only the fields needed for each challenge.
The public player uses `audio:library`. The admin library reads S3 directly.

### New installation

Export the [settings](#host-development) with production values in a private shell.
Use a direct connection for `DATABASE_MIGRATION_URL`. Check the database
host, database name, S3 endpoint and bucket before writing. Use an empty
database and a dedicated bucket with conditional PUT and DELETE support.

```sh
pnpm install --frozen-lockfile
pnpm --dir apps/web run db:push
pnpm exec tsx --conditions=react-server scripts/seed.ts init
pnpm --dir apps/web run build
pnpm --dir apps/web run start
```

Check both tracks in Dashboard → Homepage and test playback. Outside local
Compose, `init` skips populated databases and `dev` is disabled. Use
`pnpm exec tsx --conditions=react-server scripts/sync-audio.ts` to supply
missing built-in tracks on an existing installation.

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
