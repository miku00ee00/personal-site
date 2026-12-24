# AGENTS.md

Use Bun and follow the [README checks](./README.md#development). Read
[review decisions](./docs/REVIEW.md) before reporting or fixing findings.
Update [operations](./docs/operations.md) as needed. Keep every Markdown file
reachable from [README.md](./README.md).

- Keep UI and docs in English. Preserve authored content in its original language.
- Keep comments and docs brief. Explain intent and non-obvious constraints.
  Point to the relevant code for details instead of repeating it.
- Prefer arrow functions where practical.
- Follow [project structure](./docs/structure.md) for new or moved files.
  Keep hooks and atoms with their UI owner. Reserve `.service.ts` for server code.
- Require an admin session for dashboard reads and admin actions. Keep database
  access, S3 credentials and signing on the server.
- Read public content from published views. Derive titles from the first
  top-level heading.
- Store only desk item IDs, types, names and content settings. Layout stays in UI.
- Keep recordings in private `audio.asset.<id>` records. Check task ownership
  atomically and expose only selected, ready tracks through the public playlist.
- Keep site and terminal UI in their own route roots. Import tokens from
  `#site/design/tokens/*` or `#terminal/design/tokens/*` in StyleX declarations
  and from the corresponding `design/index` elsewhere.
- Keep styles in their component. Extract a `.style.ts` module when multiple
  files use it.
- Reserve `src/components` for components used by both roots that have no
  dependency on either design system.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
