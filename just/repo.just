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

_test-repo:
    {{ pnpm }} exec node --import tsx --test scripts/seed/*.test.ts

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
db-push:
    @{{ manage }} db:push

# Add missing posts, thoughts, settings and media without replacing edits
[arg('dataset', pattern='init|dev')]
[group('data')]
seed dataset="dev":
    @{{ manage }} seed "$1"

# Replace this worktree's database and bucket with a fresh dataset
[arg('dataset', pattern='init|dev')]
[confirm("Erase the database, passkeys and all uploads for " + project + " and reseed? [y/N]")]
[group('data')]
reset dataset:
    @{{ manage }} reset "$1"

# Upload missing built-in tracks
[group('data')]
storage-audio:
    {{ pnpm }} exec tsx --conditions=react-server scripts/sync-audio.ts

# Measure post and thought images. Use --refresh to recheck sizes and --apply to save.
[group('data')]
backfill-images *args:
    {{ pnpm }} exec tsx --conditions=react-server scripts/backfill-images.ts "$@"
