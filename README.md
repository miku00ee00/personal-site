# Personal Site

A personal site and single-owner CMS built with Next.js, StyleX, PostgreSQL and S3.

## Getting started

Install [just](https://just.systems/) and Docker with Compose. On Windows,
use Docker Desktop with WSL 2 and run the commands inside WSL. Keep loopback
ports 80, 443 and 5432 free for the shared proxy.

Run `just up`, then `just trust` once per machine to trust the project's local
CA. See [local domains](./docs/operations.md#local-domains) for manual setup.
Open `/auth` on the printed HTTPS site and sign in with `AUTH_TOKEN` from
`.env.development`. The example token is public.

Each worktree has a persistent ID for Web, S3 and PostgreSQL. To choose one,
set `DEV_ID=infra` in `.env.development` and run `just up` or
`just start`. The website will be at `https://infra.web.localhost`.

```sh
just up         # Start this worktree
just start      # Start a production preview, building it if missing
just status     # Show health and connection URLs for all services
just trust      # Trust the local CA shared by linked worktrees
just untrust    # Remove that trust
just proxy-ca   # Export the public root certificate again
just logs       # Follow all logs, or use just logs web
just down       # Stop this worktree and keep its data
just uninstall  # Confirm deletion of this worktree's containers, volumes and image
```

Each worktree has its own database, uploads, dependencies and build outputs.
**Uninstall permanently deletes the local database and uploads.** It keeps
your source and `.env.development`. See [local development](./docs/operations.md#host-development)
for details.

## Development

Run `just` to list [tasks](./Justfile) or `just help test` for usage.
Run `just up` for hot reload or `just start` for a production preview.
The preview reuses the last build for this ID. After edits, run `just build && just start`
to refresh it. Both commands and `just db-push` work with the server stopped.
Checks and other data tasks use the running [web container](./Dockerfile).

The [image](./Dockerfile) provides Node.js 24 and pnpm 12. Web tests use Vitest.
The [Justfile](./Justfile) runs repository tasks and delegates Web commands
to [apps/web](./apps/web/package.json). Use `just analyze`
for Turbopack bundles and `just lighthouse [URL]` for a
[performance report](./docs/operations.md#performance-analysis).
Run `just fmt` and `just lint` with optional paths to narrow the checks.
Use `just fmt-fix <paths>` and `just lint-fix <paths>` on changed files.

### Cleanup

Run `just down` first. Use `just clean --dry-run` to preview removal of host
build outputs, caches, coverage and Lighthouse reports. `just clean` leaves
Docker volumes, dependencies and source files in place.

Use `just clean --all --dry-run` to preview a full cleanup. `just clean --all`
opens Git's interactive prompt and **can delete new source files and dependencies**.
Stage work you want to keep or choose `quit` to cancel. Both modes preserve
`.env*` and `*.pem`. After a full cleanup, run `just up` again.

### Linting

Add custom rules to the [Oxlint plugin](./packages/oxlint-plugin/index.mts)
and enable them in [oxlint.config.mts](./oxlint.config.mts). Both `just lint`
and `just check` run `repo/check-doc` once when linting this config.
Use `just lint oxlint.config.mts` for a quick documentation check.

[Oxlint suppressions](./oxlint-suppressions.json) track existing
`no-restricted-globals` counts per file. After reducing a count, run
`just lint --prune-suppressions` from the repository root and commit
the updated file. Keep new violations out of the baseline.

### Rust commands

Try `wc -l help.txt` or `snake` at `/terminal/bash` on the running site.
Web builds use [checked-in Wasm](./docs/operations.md#wasm-builds).
After Rust changes, run `just wasm wc` or `just wasm snake` to refresh the package.
Run [native commands](./packages/commands/src/lib.rs) in the same container.

```sh
just run wc --help
just run wc -l < README.md
printf 'hello world\n' | just run wc
```

### Verification

Run `just check` and `just test` as in [CI](./.github/workflows/ci.yml), then
`git diff --check`. The image includes Rust, rustfmt and Clippy.

| Scope             | Checks            | Tests            |
| ----------------- | ----------------- | ---------------- |
| Entire repository | `just check`      | `just test`      |
| Web               | `just check web`  | `just test web`  |
| Rust              | `just check rust` | `just test rust` |

The full check also covers scripts, the Oxlint plugin, documentation and Justfiles.
Pass test filters after the scope, e.g. `just test web counters.atom` or
`just test rust wc`. Build after runtime, routing or cache changes.
Verify affected flows and narrow layouts in a browser.

## Documentation

- [Project structure](./docs/structure.md) — file placement and naming
- [Operations](./docs/operations.md) — setup, maintenance and deployment
- [TODO](./docs/TODO.md) — planned changes
- [AGENTS.md](./AGENTS.md) — development rules
- [REVIEW.md](./docs/REVIEW.md) — accepted trade-offs and when to revisit them

## License

[GPL-3.0-only](./LICENSE) covers the [source](https://github.com/miku00ee00/personal-site).
Authored posts and photographs are excluded. Dependencies and media retain their
licenses, including [“Miku feat. Hatsune Miku” by Anamanaguchi](https://anamanaguchi.bandcamp.com/track/miku-feat-hatsune-miku).
