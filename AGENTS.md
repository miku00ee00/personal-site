# AGENTS.md

English-only personal site and CMS. Use Bun and the scripts in `package.json`.
Keep setup and operations in [README.md](./README.md), development rules here
and deferred work in `handoffs/`. Update affected docs in English and list every
Markdown file in the [documentation index](./README.md#documentation).

## Boundaries

- Authenticate dashboard reads and admin actions with the admin token session.
  Keep PostgreSQL, S3 credentials and signing on the server. Read initial data
  directly from Server Components. Use [visitor Server Functions](./src/lib/server/actions/visitor.actions.ts)
  for desk interactions. Validate inputs on the server and expose only public
  data. Keep moderation in authenticated actions. Update the
  [request flow](./README.md#request-flow) when changing these boundaries.
  Sign browser uploads and keep editor uploads under `files/`.
- Define tables in [db.table.ts](./src/lib/server/db/db.table.ts)
  and views in [db.view.ts](./src/lib/server/db/db.view.ts).
  Infer types from Drizzle. Keep initial records and opt-in test data in
  [seed.ts](./scripts/seed.ts). Keep database resets independent of S3.
  Follow the [database workflow](./README.md#database).
  Change cache tags, consumers and invalidation together.
- Use unprefixed routes and import English defaults from the shared dictionary.
  Preserve business content in its original language. No AI translation.
- Persist content, visibility and publish time. Derive titles from the first
  top-level heading. Read public content from published views and derive
  summaries with shared document helpers. Render read-only documents on the
  server and isolate interactive controls from the dashboard editor.
- Persist only desk item IDs, types, names and content configuration. The public
  desk owns responsive composition and interactions. Keep geometry and
  appearance in components. No visitor layout storage or public admin state.
- Keep each recording in private `audio.asset.<id>` config, separate from desk
  state. Check task ownership atomically. Expose only selected, ready recordings
  through the public playlist service. Keep playback, spectra and captions in S3.
  Keep FFmpeg imports scoped to the homepage editor.

## Organization

- `src/app` owns routes, layouts and handlers. Colocate local UI in `_components`
  and page or route hooks in `_hooks`. Keep editor-private hooks with the editor.
  Put named UI in components, avoiding `page.client.tsx`.
- Public and admin roots own their shells, providers, scrolling and assets.
  Never import between their route components. Group public UI under `layout`,
  `desk`, `record-player` and `display`. Keep the system guide local.
  Dashboard features live in `src/app/(admin)/dashboard/_components/features/`.
  Homepage editors and the audio library belong in `home`.
- `src/components/ui` holds reusable primitives and editors. Use
  `src/components/shared` for site-wide UI, including neutral theme controls.
- `src/lib/client` owns browser adapters for `images`, `files` and `theme`.
  Group Server Actions by domain in `src/lib/server/actions`. Keep domain
  services and caches in their feature directories under `src/lib/server`. Keep `src/lib/shared` and utility
  barrels environment-neutral. Import auth and image services from their owners.
  Shared modules and scripts must never import routes.
- Use `#components/*`, `#design/*`, `#lib/*` and `#types/*` across areas and
  relative imports inside features. Keep domain types, schemas, helpers, tests
  and styles together. Reserve `src/types` for cross-domain types and declarations.

## Implementation

- Write small functions with explicit inputs and returns. Separate pure
  transformations, service I/O and hook effects. Prefer `const`, readonly
  boundaries, derived UI values and functional state updates. Local mutation
  and simple loops are fine when clearer.
- Prefer named transformations, `map`, `filter` and existing `es-toolkit` helpers.
  Use discriminated unions and `ts-pattern` for complex exhaustive matching.
  Validate external inputs with Zod and prefer inference to assertions.
  Add abstractions and dependencies only for concrete needs.
- Use lowercase kebab-case directories and `<subject>.<role>.ts(x)` files.
  Roles include `.component`, `.hook`, `.type`, `.const`, `.schema`, `.helper`,
  `.service`, `.extension`, `.registry` and `.atom`. Use PascalCase components
  and `useXxx` hooks. Reserve `.client` and `.server` for runtime boundaries and
  `.test` for tests. Preserve framework, tool, declaration, generated and index
  filenames. Never edit generated files.
- Use StyleX with typed `xstyle`, explicit variants and sizes. Match the
  component basename for `.style.ts` and adapter `.css`. Keep colors, materials,
  lighting and theme overrides in `src/design/tokens.stylex.ts`. Scene composition
  and interaction markers belong in `(site)/_design`. Limit CSS to root resets
  and scoped third-party adapters consuming StyleX variables. No Tailwind or Sass.

## Verification

Preserve unrelated changes and avoid destructive Git operations unless requested.
[Format and lint affected files](./README.md#development), then follow
[verification](./README.md#verification). Reuse checks for simple changes.
Test behavior near its owner, prioritizing integrity, authorization, compatibility
and algorithms. Verify changed UI and desk interactions in a browser.
Report unrun checks. Keep commits focused with imperative Conventional Commit
subjects (`feat:`, `fix:`, `refactor:`, `chore:`, `docs:`).

<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
