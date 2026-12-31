# Personal Site

A personal site and single-owner CMS built with Next.js, StyleX, PostgreSQL and S3.

## Getting started

Install [just](https://just.systems/) and Docker with Compose. On Windows,
run the commands inside WSL 2 with Docker Desktop. Keep loopback ports 80,
443 and 5432 free.

Run `just up`, then `just trust` once per machine for the [local CA](./docs/operations.md#local-access).
Open `/auth` on the printed HTTPS site and sign in with `AUTH_TOKEN` from
`.env.development`. The example token is public.

Linked worktrees share Caddy, PostgreSQL and SeaweedFS. Each checkout gets
its own database, login, S3 bucket and Web container. To choose the website
address, set `DEV_ID=infra` in `.env.development` and run `just up`.
The website will be at `https://infra.web.localhost`.

First startup loads [development data](./docs/operations.md#sample-data).
Use `SEED=init just up` for the welcome entries or `SEED=none just up` for an
empty site. Restarts preserve edits and deletions.

```sh
just up         # Start this worktree
just start      # Start a production preview, building it if missing
just status     # Show health and connection URLs for all services
just trust      # Trust the local CA shared by linked worktrees
just untrust    # Remove that trust
just proxy-ca   # Export the public root certificate again
just logs       # Follow Web logs, or use just logs storage
just down       # Stop this worktree and keep its data
just seed dev   # Fill gaps without overwriting edits
just reset init # Confirm replacing this database and bucket with welcome data
just uninstall  # Confirm removal of this worktree's services, data and caches
```

**Reset and uninstall delete this checkout's database and uploads.**
Read [worktree maintenance](./docs/operations.md#worktrees) before moving a checkout.

## Development

Run `just` to list tasks or `just help <task>` for details. With the Web
container running, run `just check`, `just test` and `git diff --check`.

After runtime, routing or cache changes, run `just build && just start` for a
fresh production preview. `just start` alone can reuse an older build.
Verify affected flows and narrow layouts in a browser. Return to development with `just up`.

## Documentation

- [Development rules](./AGENTS.md) and [server Effects](./AGENTS.md#server-effects)
- [Operations](./docs/operations.md) and [deployment](./docs/operations.md#deployment)
- [Review decisions](./docs/REVIEW.md)
- [Planned work](./docs/TODO.md)

## License

[GPL-3.0-only](./LICENSE) covers the [source](https://github.com/miku00ee00/personal-site).
Authored posts and photographs are excluded. Dependencies and media retain their
licenses, including [“Miku feat. Hatsune Miku” by Anamanaguchi](https://anamanaguchi.bandcamp.com/track/miku-feat-hatsune-miku).
