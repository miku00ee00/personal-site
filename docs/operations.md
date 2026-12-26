# Operations

## Configuration

Fail fast on missing [settings](../apps/web/src/modules/env/env.schema.ts) used by each command.
Keep secrets out of Git and replace local credentials in production.

- Rotating `AUTH_TOKEN` invalidates [seven-day sessions](../apps/web/src/services/auth/session.service.ts) but leaves the passkey active.
  Development logs can include the sign-in token. Use a local token and redact logs.
- Rebuild after changing `NEXT_PUBLIC_APP_TIMEZONE`.
- `db:push` needs a direct `DATABASE_MIGRATION_URL` to the same database as `DATABASE_URL`.
- [Audio sync](../scripts/sync-audio.ts) loads all [server settings](../apps/web/src/modules/env/env.service.ts).
  Both server and browser must reach `S3_PUBLIC_URL`.

## Host development

Use [Bun](../package.json) and Node.js 22.18+ (24 in CI).
Run `just services` to start PostgreSQL and S3 with [Compose](../compose.yaml).
Create `.env.development` at the repository root with these local settings.
Fill in a private `AUTH_TOKEN` before starting the site.

```dotenv
DATABASE_URL=postgresql://site:site-local@127.0.0.1:5432/personal_site
DATABASE_MIGRATION_URL=$DATABASE_URL
S3_ENDPOINT=http://127.0.0.1:8333
S3_REGION=us-east-1
S3_ACCESS_KEY_ID=site-local
S3_SECRET_ACCESS_KEY=site-local-storage
S3_FORCE_PATH_STYLE=true
S3_BUCKET=personal-site
S3_PUBLIC_URL=$S3_ENDPOINT/$S3_BUCKET
NEXT_PUBLIC_APP_TIMEZONE=America/New_York
AUTH_TOKEN=
```

The [Justfile](../Justfile) passes this file to local web and data tasks.
With services running, use `just dev` for hot reload at [localhost:3000](http://localhost:3000).
To preview a production build on the same port, stop `just dev` with Ctrl+C
and run `just build && just start`.
Use the Bun commands below for deployment.

Use `just install` to install locked dependencies and generate the editor's
language list. Web scripts live in [apps/web](../apps/web/package.json).
If uploads or playback fail, check bucket CORS overrides against
[Compose](../compose.yaml). For LAN access, add the host to
[`allowedDevOrigins`](../apps/web/next.config.mts).

### Local latency

Both delays default to zero. Set them on the local server command to keep
database delays out of builds and deployments. Use a production build to test
automatic prefetching, which is disabled in `just dev`.

```sh
just build
NEXT_DELAY_MS=150 DB_DELAY_MS=500 just start
```

- [`NEXT_DELAY_MS`](../apps/web/src/proxy.ts) delays page and RSC requests on
  `localhost` and `127.0.0.1`. Look for `next-delay` in Network → Timing.
- [`DB_DELAY_MS`](../apps/web/src/modules/db/db.factory.ts) adds one wait per
  query or batch and logs it as `[db]`. Cached reads skip the wait.

### Performance analysis

Run `just analyze` to inspect production bundles at [localhost:4000](http://localhost:4000).
Filter by route and switch between client and server to trace large imports.
Use `just analyze --output` to save the analysis under `apps/web/.next/diagnostics/analyze/`
without starting the viewer. Neither command requires a running site.

Lighthouse audits a running page in headless Chrome and needs Node.js 22.19+.
Stop `just dev` and run `just build && just start` with simulated delays off.
In another shell, run `just lighthouse` for a mobile audit of
[the homepage](http://localhost:3000). Put flags after the URL,
e.g. `just lighthouse http://localhost:3000/posts --preset=desktop`.
Each run replaces `apps/web/lighthouse.html` and opens it in your browser.
Pass `--no-view` after the URL to skip opening the report.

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

In `just dev`, each full page load picks a random local sample. To preview
a specific condition, open [snow](http://localhost:3000/?weather=snow) or replace
`snow` with `rain`, `storm`, `cloudy`, `fog`, `clear`, `night` or `fallback`.
These samples skip location and weather requests. Production ignores the parameter.

## Wasm builds

Web development and deployment use the prebuilt [wc](../packages/wc-wasm/pkg/)
and [snake](../packages/snake-wasm/pkg/) packages.
Turbopack emits the binary as a hashed asset with a one-year production cache.
In a fresh terminal, `wc`, `wc --help` and `man wc` show the same manual without
loading Wasm. Run `wc -l help.txt` twice and check for a single successful
`.wasm` request. Running `snake` should load a separate binary.

The default board is 16×12. Use `snake 24x16` or `snake 24 16` to set the
width (8–32) and height (6–20). Edges wrap. Press M to toggle autoplay.
Arrow keys or WASD take over. Space pauses, R restarts and Ctrl+C exits.
In Tree, select `snake` to play and press Esc to return.

Both modes start at 1×. Set the starting mode's speed with `--speed N`, e.g.
`snake --auto --speed 16 24x16`. Use `+` or `-` to adjust speed. Manual
(0.5–4×) and auto (0.5–128×) remember their speeds separately within a session.

To embed the game, render [`<Snake auto controls={false} />`](../apps/web/src/components/snake/snake.component.tsx).
For a plain canvas, call [`await createSnake(canvas, { auto: true })`](../apps/web/src/components/snake/snake.browser.ts)
and call `game.destroy()` on removal. Each board suspends while hidden or offscreen.
Both accept a partial [palette](../apps/web/src/components/snake/palette.ts),
e.g. `palette: { background: "#141414", body: "#8ae234" }`. Change the prop
or call `game.setPalette(palette)` to recolor a running game.

Run `just wasm-setup` once to add the Rust target. The [Cargo alias](../.cargo/config.toml)
runs the [xtask](../packages/xtask/src/main.rs) with the bindings library in
`Cargo.lock`. No separate CLI is needed.

- `cargo wasm snake` or `just wasm wc` rebuilds one module. Run `cargo wasm` to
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
  so deployments can use a plain Bun install without just.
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
Pause writes during schema changes. Public queries filter by `status = 'show'`.

Use the [seed script](../scripts/seed.ts) as a reference for imports. Direct SQL
writes bypass document and visibility validation.

Run `just db-push` before building locally. To add welcome entries to an empty
database, run `just storage-audio` and `just db-reset --if-empty`.

**Both commands below erase all site data in `DATABASE_URL`.** Use a disposable
database. Both ask for confirmation.
[Seeding](../scripts/seed.ts) leaves S3 untouched. Restart the server to clear cached pages.

- `just db-reset` restores welcome entries and site defaults.
- `just db-seed` also adds sample data.

## Publishing and privacy

- Site content caches have no time-based revalidation or expiry. Writes invalidate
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
  [File links](../apps/web/src/app/terminal/tree/_components/renders/row.component.tsx)
  prefetch shells automatically. Opening a file or returning to its launcher
  starts a full prefetch of the destination alongside navigation.
  In production, open a post from `/terminal`, close it and repeat.
  The first return can fetch `tree?open=posts`. Subsequent visits should reuse
  the route data. Clicking before the shell loads can cause duplicate requests.
  Expect new requests in `just dev`, which skips prefetching.
- After 60 idle seconds in Tree or at a Bash prompt, the small desk terminal
  shows Snake. The first interaction wakes it without changing the session.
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
- Expand `guestbook/` to see all published notes. The local draft is excluded from the count.
  The [directory](../apps/web/src/app/terminal/_helpers/filesystem.helper.ts) links files to
  Less or Vim. The first matching [renderer](../apps/web/src/app/terminal/tree/_components/renders/index.tsx)
  controls the row. The `->` link opens the site URL, including from the desk.
- `wc [-lwmc] <file>` passes the same text as `cat` to Rust in the browser.
  The default counts newlines, whitespace-separated words and UTF-8 bytes.
  Use `-m` for Unicode scalar values.
- `cat`, `wc`, `less` and `vim` share a [document cache](../apps/web/src/app/terminal/_services/document.service.ts).
  Invalidate `post(id)`, `thoughts` or `config(GUESTBOOK)` after out-of-band edits.
  [Public files](../apps/web/src/app/terminal/_services/file.service.ts) load on the server.
  Only local drafts and preferences need browser storage.
- The terminal uses internal Next.js serializers for `robots.txt` and `sitemap.xml`.
  After upgrading Next.js, compare both files with their public responses.
- The [directory](../apps/web/src/app/terminal/_services/directory.service.ts) and
  [Bash index](../apps/web/src/app/terminal/bash/page.tsx) revalidate after 10 minutes.
  Tree and Bash share one [counter refresh](../apps/web/src/app/terminal/_atoms/counters.atom.ts)
  per minute while mounted. Tree animates changes. Likes save independently.
  Catch-up hearts never write likes.
- `vim guestbook/new.md` edits a local draft. `:wq` saves and closes it.
  Select **Publish** in Vim to review the draft. Confirming makes the
  [entry](../apps/web/src/app/terminal/_actions/guestbook.actions.ts)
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
   sync [built-in tracks](../apps/web/storage/audio) using the commands below.
3. Supply settings at build time and runtime. From the repository root, use
   `bun run --cwd apps/web build`. With `apps/web` as the working directory,
   use `bun run build`.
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

Export the [settings](#host-development) with production values in a private shell.
Use a direct connection for `DATABASE_MIGRATION_URL`. Check the database
host, database name, S3 endpoint and bucket before writing. Use an empty
database and a dedicated bucket with conditional PUT and DELETE support.

```sh
bun install --frozen-lockfile
bun run --cwd apps/web db:push
bun --conditions=react-server scripts/sync-audio.ts
bun scripts/seed.ts resetdb --if-empty
bun run --cwd apps/web build
bun run --cwd apps/web start
```

Check both tracks in Dashboard → Homepage and test playback. The guarded seed
also creates welcome entries, statistics and the guestbook. Never reset an
existing installation to upgrade it.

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
