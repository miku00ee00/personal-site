# Personal Site

A personal site and single-owner CMS built with Next.js, StyleX, PostgreSQL and S3.

## Getting started

Use the [pinned Bun version](./package.json), [just](https://just.systems/) and
Docker Compose. Create `.env.development` at the repository root with the
[local settings](./docs/operations.md#host-development) and a private `AUTH_TOKEN`.

```sh
just services
just install
just db-push
just dev
```

Open the [site](http://localhost:3000) or [sign in](http://localhost:3000/auth).
Stop PostgreSQL and S3 with `docker compose stop`.

## Development

Run `just` or `just help` to list [tasks](./Justfile). Use `just help dev` for
examples and `just dev --help` for all Next.js dev options. In the list,
`*args` accepts zero or more arguments and `+paths` requires at least one path.
For a local production preview, stop `just dev` and run `just build && just start`.
Both servers default to port 3000.
See [host development](./docs/operations.md#host-development) for environment settings.

The [Justfile](./Justfile) runs repository tasks and delegates Web commands
to [apps/web](./apps/web/package.json). Use `just analyze`
for Turbopack bundles and `just lighthouse [URL]` for a
[performance report](./docs/operations.md#performance-analysis).
Run `just fmt` and `just lint` with optional paths to narrow the checks.
Use `just fmt-fix <paths>` and `just lint-fix <paths>` on changed files.

### Cleanup

Stop local servers and preview with `just clean --dry-run`. Run `just clean` to
remove build outputs, caches, coverage and Lighthouse reports. Dependencies,
installed Wasm tools and new source files stay in place.

Use `just clean --all --dry-run` to preview a full cleanup. `just clean --all`
opens Git's interactive prompt and **can delete new source files and dependencies**.
Stage work you want to keep or choose `quit` to cancel. Both modes preserve
`.env*` and `*.pem`. After a full cleanup, run `just install` again.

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

Try `wc -l help.txt` or `snake` in the [web terminal](http://localhost:3000/terminal/bash).
Web builds use [checked-in Wasm](./docs/operations.md#wasm-builds).
After Rust changes, run `cargo wasm wc` or `cargo wasm snake` to refresh the package.
Use stable Rust for the [native commands](./packages/commands/src/lib.rs).

```sh
just run wc --help
just run wc -l < README.md
printf 'hello world\n' | just run wc
```

### Verification

Run `just check` and `just test` as in [CI](./.github/workflows/ci.yml), then
`git diff --check`. Full verification requires stable Rust with rustfmt and Clippy.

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
