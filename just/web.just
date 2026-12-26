web := bun + " run --cwd apps/web"
web_files := "apps/web/**"

# Start Next.js with hot reload
[arg('args', help="""
    Optional Next.js flags. Run just dev for the default settings.

    First run (from the repository root)
      Install Bun, Node.js 22.18+ and Docker with Compose. Start Docker.
      Copy the "Host development" settings from docs/operations.md into
      .env.development and set AUTH_TOKEN to a private, nonempty value.

      just install     # Install dependencies and generate editor files
      just services    # Start local PostgreSQL and S3
      just db-push     # Apply the schema to the local database
      just dev         # Start Next.js with hot reload

    Daily use
      Run just services if the containers are stopped, then run just dev.
      Open the Local URL printed by Next.js (usually http://localhost:3000).
      Keep this terminal open. Press Ctrl+C to stop the web server.
      Run just dev --help to see all Next.js options.
    """)]
[group('development')]
dev *args:
    @{{ web }} dev "$@"

# Build a local production preview
[arg('args', help='Next.js build options. Run just start after the build completes.')]
[group('development')]
build *args:
    @{{ web }} build "$@"

# Serve the production build
[arg('args', help='Stop just dev first. Run just build && just start to preview on http://localhost:3000.')]
[group('development')]
start *args:
    @{{ web }} start "$@"

# Explore Turbopack bundles on port 4000
[arg('args', help='Use --port to switch ports or --output to save apps/web/.next/diagnostics/analyze/ without serving.')]
[group('performance')]
analyze *args:
    @{{ web }} analyze "$@"

# Save a page audit to apps/web/lighthouse.html
[arg('url', help='Page to audit. For a production preview, stop just dev and run just build && just start first.')]
[arg('args', help='Lighthouse options after the URL, e.g. just lighthouse http://localhost:3000/posts --preset=desktop.')]
[group('performance')]
lighthouse url="http://localhost:3000" *args:
    @bun run --cwd apps/web lighthouse "$@"

_check-web: (fmt "apps/web") (lint "apps/web")
    bun run --cwd apps/web typecheck

_test-web *args:
    bun test --cwd apps/web "$@"
