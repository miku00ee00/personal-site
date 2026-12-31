# Development rules

Use pnpm 12 and follow the [README checks](./README.md#development).
Read [review decisions](./docs/REVIEW.md) before reporting or fixing findings.

- Keep UI and docs in English. Preserve authored content in its original language.
- Keep comments and docs brief. Explain decisions, risks and procedures
  that are hard to infer from code. Update [operations](./docs/operations.md)
  as needed. Keep every Markdown file reachable from [README.md](./README.md).
- Do not add compatibility code for old behavior or data formats.
- Prefer arrow functions and named exports. Declare dependencies in the
  consuming package using the workspace catalog.
- Web builds use committed Wasm. Run `just wasm` after changing Rust sources,
  Cargo manifests, the lockfile or xtask. Commit updated `pkg/` files with the sources.

## Code ownership

Web paths are relative to [apps/web](./apps/web/AGENTS.md).

- Keep code with its consumer. Extract shared logic to the nearest common
  owner when another feature needs it. Keep private hooks, atoms and styles
  with their component.
- Use route-private folders for local code and `page.client.tsx` for page
  interactions. Group shared server logic by domain in `src/services/`
  and shared Server Actions in `src/actions/`.
- Reserve `src/modules/` for cross-runtime code and infrastructure. Keep it
  independent of business services, actions and routes. Mark server entries
  with `import "server-only"` and keep them out of client exports.
- Keep site and terminal UI in their respective route roots. Reserve
  `src/components/` for UI shared by both roots and independent of both design
  systems. Use frame messages because each iframe has its own store.
- Import StyleX tokens from `#site/design/tokens/*` or `#terminal/design/tokens/*`
  in declarations and from the corresponding `design/index` elsewhere.
  Keep desk items, book and letter copy, and layout in the UI.

## Name the file

Use `kebab-case.role.ts` or `.tsx` for JSX. Use PascalCase for components
and types, camelCase for functions and atoms. Use the `use` prefix only on
hook exports.

| Role                          | Suffix                  |
| ----------------------------- | ----------------------- |
| Component or provider         | `.component.tsx`        |
| React hook                    | `.hook.ts`              |
| Jotai atom                    | `.atom.ts`              |
| Browser operation             | `.browser.ts`           |
| Server operation              | `.service.ts`           |
| Server Actions                | `.actions.ts`           |
| Effect layer                  | `.layer.ts`             |
| Validation and derived types  | `.schema.ts`            |
| Pure computation              | `.helper.ts`            |
| Standalone types or constants | `.type.ts`, `.const.ts` |
| Shared styles                 | `.style.ts`             |
| StyleX tokens and themes      | `.stylex.ts`            |
| Tests                         | `.test.ts`              |

Keep related declarations together. Split roles when consumed independently.
Reserve `src/types/` for ambient declarations.

## Server Effects

- Keep page-specific queries [inline](<./apps/web/src/app/(site)/dashboard/posts/page.tsx>).
  In `Effect.gen`, use `const db = yield* Database` and yield the Drizzle query directly.
  Keep `Database.layer()` lazy until the first lookup.
- Services return lazy Effects. Compose with `yield*`, prefer `Effect.fn` for
  parameterized operations and keep pure helpers synchronous.
- Call `.pipe(runApp)` at the async caller. Put `"use cache"`, `cacheTag` and
  `cacheLife` there. Read cookies and headers outside the cache. Share cached
  reads in the nearest [`_queries.ts`](./apps/web/src/app/_queries.ts).
- Tag every cached config key. Use `saveConfigs` for dashboard saves, including
  a single key, and `incrementConfig` for atomic counters. Invalidate affected
  tags in the write operation only after success.
- Import runtime dependencies from [`#modules/app.layer`](./apps/web/src/modules/app.layer.ts).
  Infrastructure imports directly to avoid cycles. Share the Web runtime
  across requests. Scripts using it must `await app.dispose()` in `finally`.

## Access and publishing

- Check sessions at request entry points. Use `isAuthed` for optional sessions,
  `requireAuth` for admin actions and `requireAuthOrRedirect` for dashboard pages.
  Run protected work with `Effect.andThen` after the check. Keep ownership
  checks in business logic.
  Terminal clients may call only terminal actions and shared auth actions.
- Keep database access, S3 credentials and signing on the server. Use `getJson`
  for fixed JSON endpoints and [`downloadBytes`](./apps/web/src/services/download.service.ts)
  for user-supplied URLs so each redirect gets its own address check.
- Filter public posts and thoughts by `status = "show"`. Derive titles from
  the first top-level heading.
- Store recordings and public metadata in S3. Keep private sources out of
  manifests. Check import ownership atomically and publish all ready
  recordings in ID order.
