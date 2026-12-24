# Project structure

Use these rules for new and moved files. Keep Next.js entry points such as
`page.tsx`, `layout.tsx` and `route.ts` in their route segments.

## Choose the owner

Start with the smallest scope containing all consumers, including indirect
ones. Keep private logic in the component or beside it. Promote only the
code that gains a second consumer outside that feature.

| UI scope               | Location                                                                                                   |
| ---------------------- | ---------------------------------------------------------------------------------------------------------- |
| One page or feature    | The route's `_components/`. Group a component and its private hooks, atoms and helpers by feature.         |
| Several features       | The nearest common route's `_components/`, `_hooks/` or `_atoms/`, according to role.                      |
| Both site and terminal | `src/components/`, `src/hooks/` or `src/atoms/`, grouped by domain and independent of both design systems. |

For example, keep the clock hook and atom beside the [terminal clock](../src/app/terminal/_components/shell/clock.component.tsx).
Desk, display and player share `useWideDesk`, so it belongs in `(public)/_hooks/`.
Keep site-wide controls in `(site)/_components/ui/` and theme state in
`(site)/_design/theme/`.

Site and terminal never import each other. An iframe has its own store,
so coordinate through frame messages.

## Choose the runtime

Keep components, hooks, Jotai state and styled DOM rendering out of `src/lib`.
For code independent of a route, choose a runtime, then a domain such as
`audio/` or `files/`.

| Location            | Responsibility                                                                                                                        |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| `src/lib/shared/`   | Data contracts and computations that run on either side. No browser globals, server dependencies or UI imports.                       |
| `src/lib/client/`   | Browser operations such as history writes, image compression and file transfers.                                                      |
| `src/lib/server/`   | Server operations, storage, signing and database access. Keep Server Actions in `actions/`.                                           |
| Route-local `_lib/` | Non-React code tied to the route. For example, `(site)/_lib/server/content/` renders documents with the site's BlockNote definitions. |

Use `"use client"` at React client entry points and `import "server-only"` for
private server modules. Client code can call permitted `"use server"` actions.
Enforce admin checks on the server. Public pages may import visitor and
authentication actions. The terminal may only import visitor actions.

## Name the file

Use `kebab-case.role.ts` and switch to `.tsx` for JSX. Use PascalCase for
components and types, camelCase for functions and atoms. Put `use` on the
hook export only. Split independently consumed roles. Reserve `.service.ts`
for server code.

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

- The [playback hook](../src/hooks/audio/playback.hook.ts) subscribes to a
  [shared atom](../src/atoms/audio/playback.atom.ts). Both roots use the
  player. Only the site can [pin its controls](<../src/app/(site)/(public)/_components/record-player/record-controls.atom.ts>).
- Terminal navigation separates [path and hash parsing](../src/lib/shared/terminal/location.helper.ts),
  [browser history](../src/lib/client/terminal/navigation.browser.ts) and
  [React subscriptions](../src/hooks/terminal/location.hook.ts).
- The [file browser](<../src/app/(site)/dashboard/files/_components/>) owns
  its controls. The editor and file browser share [file transfers](../src/lib/client/files/file-transfer.browser.ts).
  Signing stays behind [S3 actions](../src/lib/server/actions/s3.actions.ts).
- Posts and thoughts share the [dashboard editor](<../src/app/(site)/dashboard/_components/content/editor/>).
  The editor and server renderer share [BlockNote rendering](<../src/app/(site)/_components/ui/blocknote/>).

## Enforcement

Use the [path aliases](../tsconfig.json) for shared code and relative imports
within a feature. `bun run lint` runs the [structure rules](../scripts/structure.mts)
through [Oxlint](../.oxlintrc.json). `structure/file-role` checks names, exports
and placement. `structure/imports` checks direct imports, re-exports and
literal dynamic imports. Review actual consumers when deciding how far to
share a module.
