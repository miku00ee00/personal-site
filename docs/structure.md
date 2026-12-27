# Project structure

| Location                  | Contents                                                                                                              |
| ------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| Repository root           | Workspace manifests and lockfiles, [local tasks](../Justfile), Compose and repository-wide checks                     |
| [just/](../just/)         | Task definitions for the repository, Web, Rust and data services                                                      |
| [apps/web/](../apps/web/) | Next.js routes, public assets, built-in audio, app dependencies and Next.js, StyleX, Vitest and Drizzle configuration |
| [packages/](../packages/) | Internal libraries, command implementations and tools, each with its own manifest and tests                           |
| [scripts/](../scripts/)   | Repository tasks such as code generation, seeding and audio sync                                                      |
| [docs/](./)               | Development conventions, operations and review decisions                                                              |

Declare dependencies in the package that uses them. Keep JavaScript workspaces
and dependency versions in [pnpm-workspace.yaml](../pnpm-workspace.yaml).
Use `catalog:` in package manifests. List Rust packages in
[Cargo.toml](../Cargo.toml) so Cargo skips JavaScript-only directories.
Keep intermediate files in the owning build directory, such as `apps/web/.next/`
or Cargo's shared `target/`. Track the [browser bindings](./operations.md#wasm-builds)
in each Wasm crate's `pkg/` directory.

Web paths below are relative to [apps/web/](../apps/web/). Keep Next.js entry
points such as `page.tsx`, `layout.tsx` and `route.ts` in their route segments.

## Choose the owner

Start with the smallest scope containing all consumers, including indirect
ones. Keep private logic in the component or beside it. Promote only the
code that gains a second consumer outside that feature.
Use the [path aliases](../apps/web/tsconfig.json) for shared code and relative imports
within a feature.

| UI scope               | Location                                                                                                   |
| ---------------------- | ---------------------------------------------------------------------------------------------------------- |
| One page or feature    | The route's `_components/`. Group a component and its private hooks, atoms and helpers by feature.         |
| Several features       | The nearest common route's `_components/`, `_hooks/` or `_atoms/`, according to role.                      |
| Both site and terminal | `src/components/`, `src/hooks/` or `src/atoms/`, grouped by domain and independent of both design systems. |

For example, keep the clock hook and atom beside the [terminal clock](../apps/web/src/app/terminal/_components/header/clock.component.tsx).
Desk, display and player share `useWideDesk`, so it belongs in `(public)/_hooks/`.
Keep site-wide controls in `(site)/_components/ui/` and theme state in
`(site)/_design/theme/`.

[Oxlint](../oxlint.config.mts) allows imports from shared code, the current
route and its ancestors. Private folders (`_*`) belong to their enclosing
route. Tests are exempt from this rule.

Site and terminal never import each other. An iframe has its own store,
so coordinate through frame messages.

## Organize routes and shared modules

Keep reads, authorization and server rendering in `page.tsx`. Put page-level
interactions in [page.client.tsx](<../apps/web/src/app/(site)/dashboard/posts/page.client.tsx>)
and persistent layout behavior in [layout.client.tsx](../apps/web/src/app/terminal/layout.client.tsx).
For a single interactive control, keep the client boundary on that component.

| Location                                                                                                     | Responsibility                                                                                                               |
| ------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------- |
| Route-local `_services/`                                                                                     | Server operations such as [site document rendering](<../apps/web/src/app/(site)/_services/content/>)                         |
| Route-local `_actions/`                                                                                      | Server Actions owned by a route, such as [post edits](<../apps/web/src/app/(site)/dashboard/posts/_actions/post.actions.ts>) |
| Route-local `_helpers/` and `_browser/`                                                                      | Computations and browser operations shared within a route                                                                    |
| [src/actions/](../apps/web/src/actions/)                                                                     | Server Actions shared by the site and terminal.                                                                              |
| [src/services/](../apps/web/src/services/)                                                                   | Shared server-side business logic grouped by domain, such as [authentication](../apps/web/src/services/auth/).               |
| [src/modules/](../apps/web/src/modules/)                                                                     | Code usable by both client and server, plus infrastructure with separate runtime-specific entry points.                      |
| [db](../apps/web/src/modules/db/), [s3](../apps/web/src/modules/s3/) and [env](../apps/web/src/modules/env/) | Database, object storage and environment configuration                                                                       |

Import server settings from `#env/env.service` and public settings from `#env/env.browser`.

Import directly from the file that owns a symbol by default. Use an
`index.ts` only for a deliberate public API, such as the
[configuration schemas](../apps/web/src/modules/config/index.ts).
Mark server-only entries with `import "server-only"`. Keep services out of
client-facing entries and use relative imports within a domain.

Keep modules independent of business services, actions and routes. Keep portable
schemas and helpers free of browser globals and server dependencies.

Use `requireAuth("redirect")` for dashboard pages and `withAuth` for protected
actions and service reads. Both route roots share
[authentication actions](../apps/web/src/actions/auth.actions.ts).
Terminal clients can only call these and
[terminal actions](../apps/web/src/app/terminal/_actions/).

## Rust commands

The [Cargo workspace](../Cargo.toml) uses `repo-` for internal crates.
Keep [input and output](../packages/command-core/src/lib.rs) independent of the host.
Put each command and its tests in one module, such as [wc](../packages/commands/src/wc.rs).
Expose the command in [repo-commands](../packages/commands/src/lib.rs) for both
the [native runner](../packages/commands/src/main.rs) and [Wasm bindings](../packages/wc-wasm/src/lib.rs).
Only the native runner dispatches Rust commands by name.

Define `name`, `description`, `input` and `run` with
[defineCommand](../apps/web/src/app/terminal/bash/_components/commands/command.helper.ts).
Register commands in [useCommands](../apps/web/src/app/terminal/bash/_components/commands/commands.hook.ts).
The [registry](../apps/web/src/app/terminal/bash/_components/commands.helper.ts) lists every command
in help and completion. Define aliases on the command to share its handler and manual.
Bind UI state in hooks. [Inputs](../apps/web/src/app/terminal/bash/_components/commands/input.helper.ts)
parse arguments before `run`. For example, [cat and wc](../apps/web/src/app/terminal/bash/_components/commands/files.command.ts)
share `textFile()`. The latter adds `withFlags()` and uses
[readOutput](../apps/web/src/app/terminal/bash/_components/wasm.browser.ts) to read and free the result.

[withWasm](../apps/web/src/modules/wasm/loader.browser.ts) passes typed exports and
memory to a handler. For interactive commands, `display({ content, controls })`
mounts a React node until the command finishes or is cancelled. The
[Hungry Bird command](../apps/web/src/app/terminal/bash/_components/commands/bird.command.tsx)
forwards controls to the shell. The [shared component](../apps/web/src/components/bird/bird-game.component.tsx)
owns the [Canvas game](../apps/web/src/components/bird/bird-game.browser.ts) and frees
its Wasm instance on unmount. Keep frame updates out of the command registry.

Default to one Wasm package per Rust-backed command. Related commands can
share a package by importing the same `#wasm/<name>` and calling its exports.
Register each `packages/<name>-wasm/` cdylib (`repo-<name>-wasm`) in the workspace
and list it and its local dependencies in the [xtask](../packages/xtask/src/main.rs).
For custom APIs, use [`loadWasm(import("#wasm/<name>"))`](../apps/web/src/modules/wasm/loader.browser.ts)
in the owning feature. Keep import paths literal.

## Name the file

Use `kebab-case.role.ts` and switch to `.tsx` for JSX. Use PascalCase for
components and types, camelCase for functions and atoms. Put `use` on the
hook export only. Split independently consumed roles. Reserve `.service.ts`
for server code.

A single-file domain uses `src/modules/<domain>.ts`, such as
[cache.ts](../apps/web/src/modules/cache.ts). Create a domain folder and
add role suffixes when the implementation needs multiple files.

Name components for their role within the feature, such as `Nav` or `PostEditor`.
Related components can share a file. Prefer named exports except for route
entries, page clients and dynamically loaded components.

| Role                             | File and export                                                                           |
| -------------------------------- | ----------------------------------------------------------------------------------------- |
| React component or provider      | `record-player.component.tsx` → `RecordPlayer`                                            |
| React hook                       | `clock.hook.ts` → `useClock`, `content-list.hook.tsx` → `useContentList`                  |
| Jotai atom or atom factory       | `lamp.atom.ts` → `lampOnAtom`, `stored-preference.atom.ts` → `createStoredPreferenceAtom` |
| Browser operation                | `scroll-lock.browser.ts` → `lockScrolling`                                                |
| Server operation                 | `audio-import.service.ts` → `importAudioFromUrl`                                          |
| Server Actions                   | `s3.actions.ts` → `signObjectUpload`                                                      |
| Validation and derived types     | `document.schema.ts` → `documentSchema`, `BlockDocument`                                  |
| Computation                      | `file.helper.ts` → `formatSize`                                                           |
| Standalone types or constants    | `theme.type.ts`, `theme.const.ts`                                                         |
| Styles used by multiple files    | `record-controls.style.ts`. Keep single-use styles in the component.                      |
| StyleX tokens, themes or markers | `color.stylex.ts`                                                                         |
| Tests                            | `file.helper.test.ts` beside `file.helper.ts`                                             |

Keep specialized roles such as `.factory.ts`, `.instance.ts`, `.table.ts`,
`.view.ts`, `.extension.ts` and `.registry.tsx` for those specific jobs.
Reserve `src/types/` for ambient declarations.

## Examples

- The [playback hook](../apps/web/src/hooks/audio/playback.hook.ts) subscribes to a
  [shared atom](../apps/web/src/atoms/audio/playback.atom.ts). Both roots use the
  player. Only the site can [pin its controls](<../apps/web/src/app/(site)/(public)/_components/record-player/record-controls.atom.ts>).
- [Terminal programs](../apps/web/src/app/terminal/) use App Router pages and
  [shared navigation](../apps/web/src/app/terminal/_components/navigation/navigation.hook.ts).
  Only the [desk display](<../apps/web/src/app/(site)/(public)/_components/display/>) owns
  homepage fragments. Both roots share [URL parsing](../apps/web/src/modules/routes/terminal/location.helper.ts).
- The [file browser](<../apps/web/src/app/(site)/dashboard/files/_components/>) owns
  its controls. The editor and file browser share [file transfers](<../apps/web/src/app/(site)/dashboard/_browser/file-transfer.browser.ts>).
  Signing stays behind [S3 actions](<../apps/web/src/app/(site)/dashboard/_actions/s3.actions.ts>).
- Posts and thoughts share the [dashboard editor](<../apps/web/src/app/(site)/dashboard/_components/content/editor/>).
  The editor and server renderer share [BlockNote rendering](<../apps/web/src/app/(site)/_components/blocknote/>).
