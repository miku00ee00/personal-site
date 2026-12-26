web := bun + " run --cwd apps/web"
web_files := "apps/web/**"

# Build a local production preview
[arg('args', help='Next.js build options. Run just start after the build completes.')]
[group('development')]
build *args: _dependencies
    @{{ job }} --no-deps web build "$@"

# Serve the production build, creating it first if missing
[group('development')]
start: _proxy
    @{{ job }} web preview
    @SITE_WEB_COMMAND=start {{ launch }} up --no-deps --force-recreate --wait web
    @just status

# Explore Turbopack bundles or save a snapshot with --output
[arg('port', long, pattern='[0-9]+', help='Host port for the interactive viewer.')]
[arg('output', long, value='--output', help='Save the report without serving it.')]
[group('performance')]
analyze port="4000" output="" *args:
    @shift 2 && {{ web }} analyze --output "$@"
    # Next's viewer listens on container loopback. Serve its static report on the published port.
    @if [ -z "{{ output }}" ]; then \
        echo "Analyzer: http://localhost:{{ port }}"; \
        {{ compose }} run --rm --no-deps -p 127.0.0.1:{{ port }}:4000 --entrypoint node web \
            -e 'const serve = require("next/dist/compiled/serve-handler"); require("node:http").createServer((req, res) => serve(req, res, { public: "apps/web/.next/diagnostics/analyze" })).listen(4000)'; \
    fi

# Save a page audit to apps/web/lighthouse.html
[arg('url', help='URL inside the web container. Use http://localhost:3000 for this worktree.')]
[arg('args', help='Lighthouse options after the URL, e.g. just lighthouse http://localhost:3000/posts --preset=desktop.')]
[group('performance')]
lighthouse url="http://localhost:3000" *args:
    @{{ web }} lighthouse "$@" --no-view --chrome-flags='--headless --no-sandbox --disable-dev-shm-usage'

_check-web: (fmt "apps/web") (lint "apps/web")
    {{ bun }} run --cwd apps/web typecheck

_test-web *args:
    {{ bun }} test --cwd apps/web "$@"
