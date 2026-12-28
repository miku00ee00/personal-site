# Install dependencies and generate editor languages
[group('development')]
install:
    {{ pnpm }} install --frozen-lockfile
    {{ pnpm }} exec node scripts/generate-code-languages.mts

# Remove build outputs, caches and reports on the host
[arg('all', long, value='--interactive', help="""
    Review all untracked files in Git, including new code and dependencies.
    Preview with just clean --all --dry-run. Choose quit to cancel.
    Local .env files and PEM keys are excluded. Run just up afterwards.
    """)]
[arg('preview', long='dry-run', short='n', value='--dry-run', help="""
    List files without deleting them. Try just clean --dry-run first.
    Run just down before cleaning. By default, just clean removes
    Next.js and Rust builds, TypeScript caches, coverage and lighthouse.html.
    It keeps dependencies, installed Wasm tools and new source files.
    """)]
[group('development')]
clean preview="" all="":
    @if [ -n "{{ all }}" ]; then \
        git clean -dx {{ if preview == "" { all } else { preview } }} \
            -e '.env*' -e '*.pem' -e .vercel/ -e .worktrees/ \
            -e /.mcp.json -e /.claude/ -e /.playwright-mcp/; \
    else \
        git clean -dx {{ if preview == "" { "--force" } else { preview } }} \
            -e '.env*' -e '*.pem' -e /target/tools/ -- \
            .next apps/web/.next apps/web/out apps/web/lighthouse.html \
            apps/web/next-env.d.ts coverage build target; \
    fi

_check-repo: (fmt "." ("!" + web_files)) (lint ("--ignore-pattern=" + web_files))
    {{ pnpm }} exec tsc --noEmit
    for file in Justfile just/*.just; do just --justfile "$file" --fmt --check; done

# Check formatting
[arg('paths', help='Files or directories. Omit to check the whole repository.')]
[group('verification')]
fmt *paths:
    {{ pnpm }} exec oxfmt --check "$@"

# Format selected files
[arg('paths', help='One or more files or directories, e.g. just fmt-fix README.md.')]
[group('verification')]
fmt-fix +paths:
    {{ pnpm }} exec oxfmt "$@"

# Lint code and check docs on full runs
[arg('paths', help='Paths or Oxlint flags. Try just lint apps/web or just lint oxlint.config.mts for docs.')]
[group('verification')]
lint *paths:
    {{ pnpm }} exec oxlint "$@"

# Apply lint fixes to selected files
[arg('paths', help='One or more files or directories, e.g. just lint-fix scripts.')]
[group('verification')]
lint-fix +paths:
    {{ pnpm }} exec oxlint --fix "$@"

# Apply the database schema
[group('data')]
db-push: _dependencies
    @{{ job }} web db:push

# Erase site data and restore welcome entries
[arg('args', help='Use --if-empty to skip a populated database. Without it, this erases site data.')]
[confirm('Erase site data in DATABASE_URL and restore welcome entries?')]
[group('data')]
db-reset *args:
    {{ pnpm }} exec tsx scripts/seed.ts resetdb "$@"

# Erase site data and load sample content
[confirm('Erase site data in DATABASE_URL and load sample content?')]
[group('data')]
db-seed:
    {{ pnpm }} exec tsx scripts/seed.ts test

# Upload missing built-in tracks
[group('data')]
storage-audio:
    {{ pnpm }} exec tsx --conditions=react-server scripts/sync-audio.ts

# Measure post and thought images. Use --refresh to recheck sizes and --apply to save.
[group('data')]
backfill-images *args:
    {{ pnpm }} exec tsx --conditions=react-server scripts/backfill-images.ts "$@"
