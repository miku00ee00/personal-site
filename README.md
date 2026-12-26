# Personal Site

A personal site and single-owner CMS built with Next.js, StyleX, PostgreSQL and S3.

## Getting started

Use the [pinned Bun version](./package.json), [just](https://just.systems/) and
Docker Compose. Set a private `AUTH_TOKEN` in `.env.development`. The Justfile
loads local defaults from [.env.example](./.env.example).

```sh
just services
just install
just db-push
just dev
```

Open the [site](http://localhost:3000) or [sign in](http://localhost:3000/auth).
Stop PostgreSQL and S3 with `docker compose stop`.

## Development

Run `just` to list [tasks](./Justfile). Use `just dev --port 3100` to change
the port or `just build && just start` for a local production preview.
See [host development](./docs/operations.md#host-development) for environment settings.

The underlying Bun scripts still work from the repository root.
Run `just fmt-fix <paths>` and `just lint-fix <paths>` on changed files.

Add custom rules to the [Oxlint plugin](./packages/oxlint-plugin/index.mts)
and enable them in [oxlint.config.mts](./oxlint.config.mts). Linting this
config runs `repo/check-doc` once for the whole repository. Use
`bun run check-doc` to check documentation separately.

[Oxlint suppressions](./oxlint-suppressions.json) track existing
`no-restricted-globals` counts per file. After reducing a count, run
`bun run lint --prune-suppressions` from the repository root and commit
the updated file. Keep new violations out of the baseline.

### Rust commands

Use stable Rust on the host. The [commands](./packages/commands/src/lib.rs) run separately
from the web terminal. See [operations](./docs/operations.md#standalone-wasm)
for the optional Wasm build.

```sh
just run wc --help
just run wc -l < README.md
printf 'hello world\n' | just run wc
```

### Verification

Run `bun run check`, `bun run test` and `git diff --check`. For Rust changes,
`just check` and `just test` cover both workspaces. Build after runtime,
routing or cache changes. Verify affected flows and narrow layouts in a browser.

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
