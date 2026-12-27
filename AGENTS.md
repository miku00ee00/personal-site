# AGENTS.md

Use pnpm 12 and follow the [README checks](./README.md#development). Read
[review decisions](./docs/REVIEW.md) before reporting or fixing findings.
Update [operations](./docs/operations.md) as needed. Keep every Markdown file
reachable from [README.md](./README.md).

Web paths are relative to [apps/web](./apps/web/AGENTS.md).

- Do not add compatibility code for old behavior or data formats.
- Keep UI and docs in English. Preserve authored content in its original language.
- Keep comments and docs brief. Explain intent and non-obvious constraints.
  Point to the relevant code for details instead of repeating it.
- Prefer arrow functions where practical.
- Follow [project structure](./docs/structure.md) for new or moved files.
  Keep hooks and atoms with their UI owner. Reserve `.service.ts` for server code.
- Reserve `src/modules/` for cross-runtime code and infrastructure. Group shared
  server logic by domain in `src/services/` and expose shared Server Actions in
  `src/actions/`. Keep route-specific code in the nearest route's private folders
  and page interactions in `page.client.tsx`.
- Require an admin session for dashboard reads and admin actions. Keep database
  access, S3 credentials and signing on the server.
- Query posts and thoughts directly on the server. Filter public reads by
  `status = "show"`. Derive titles from the first top-level heading.
- Keep desk items, book and letter copy, and layout in the UI.
- Store recordings and public metadata in S3. Keep private sources out of
  manifests. Check import ownership atomically and publish all ready
  recordings in ID order.
- Keep site and terminal UI in their own route roots. Import tokens from
  `#site/design/tokens/*` or `#terminal/design/tokens/*` in StyleX declarations
  and from the corresponding `design/index` elsewhere.
- Keep styles in their component. Extract a `.style.ts` module when multiple
  files use it.
- Reserve `src/components` for components used by both roots that have no
  dependency on either design system.
