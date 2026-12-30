#!/bin/sh
set -eu

case "$SEED" in init|dev|none) ;; *) echo "Choose SEED=init, dev or none." >&2; exit 1 ;; esac
next=apps/web/.next
# The preview job prepares the shared volumes before switching servers.
if [ "$1" != start ]; then
    : "${AUTH_TOKEN:?Set AUTH_TOKEN in .env.development}"
    if [ "$1" != seed ] || [ ! -x node_modules/.bin/tsx ]; then
        pnpm install --frozen-lockfile
    fi
    if [ "$1" = db:push ]; then exec pnpm --dir apps/web run db:push; fi

    query() { psql "$DATABASE_URL" -XAt -v ON_ERROR_STOP=1 -c "$1"; }
    empty=$(query "SELECT NOT EXISTS (
      SELECT FROM pg_namespace WHERE nspname NOT IN ('public','information_schema') AND nspname !~ '^pg_'
      UNION ALL SELECT FROM pg_class WHERE relnamespace = 'public'::regnamespace
    )")
    if [ "$empty" = t ]; then
        rm -f "$next/s3-url"
        pnpm --dir apps/web run db:push
    fi
    if [ "$1" = seed ]; then
        SEED=$2
    elif [ "$empty" != t ]; then
        SEED=none
    fi
    if [ "$SEED" != none ]; then
        pnpm exec tsx --conditions=react-server scripts/seed.ts "$SEED" || {
            echo "Seed interrupted. Run just seed $SEED to resume." >&2
            exit 1
        }
        rm -f "$next/s3-url"
    fi
    if [ "$1" = seed ]; then exit 0; fi
fi

# Prerendered pages can contain absolute URLs for this worktree's bucket.
if [ "$1" = preview ]; then
    if [ -s "$next/BUILD_ID" ] && [ -s "$next/prerender-manifest.json" ] &&
        grep -Fxq "$S3_PUBLIC_URL" "$next/s3-url" 2>/dev/null; then exit 0; fi
    set -- build
fi
case "$1" in
    dev) node scripts/generate-code-languages.mts ;;
    build)
        pnpm --dir apps/web run "$@"
        echo "$S3_PUBLIC_URL" > "$next/s3-url"
        exit 0
        ;;
esac
exec pnpm --dir apps/web run "$@"
