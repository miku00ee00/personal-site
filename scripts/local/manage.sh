#!/bin/sh
# One project per Git repository, one web container per checkout.
set -eu

action=$1
shift
project=personal-site-$SITE_WORKTREE
infra() { docker compose -f compose.infra.yaml --env-file .env.example -p "$SITE_INFRA" "$@"; }
site() { docker compose -f compose.yaml --env-file .env.example -p "$project" "$@"; }
launch() { site --env-file .env.id --env-file .env.development --env-file .env.credentials "$@"; }
job() { launch run --rm --build --quiet-build web "$@"; }

database() {
    infra exec -T -u postgres -e SITE_DB_PASSWORD postgres psql -Xq -v ON_ERROR_STOP=1 \
        -v name="site_$SITE_WORKTREE" -v remove="$1" < scripts/local/database.sql
}
bucket() {
    infra exec -T -e SITE_WORKTREE -e SITE_STORAGE_SECRET -e DEV_ID storage sh -s "$1" < scripts/local/bucket.sh
}
remove_data() {
    database true
    bucket remove
}
stop_if_idle() {
    users=$(docker ps --filter "network=${SITE_INFRA}_default" --format '{{.Label "com.docker.compose.project"}}')
    if ! printf '%s\n' "$users" | grep -qvxF "$SITE_INFRA"; then infra down; fi
}

# Serialize shared IAM changes and the last-web shutdown across linked checkouts.
lock=$SITE_GIT_DIR/site-infra.lock
while ! mkdir "$lock" 2>/dev/null; do
    if [ ! -d "$lock" ]; then echo "Cannot create $lock." >&2; exit 1; fi
    if [ -s "$lock/pid" ] && ! kill -0 "$(cat "$lock/pid")" 2>/dev/null; then
        echo "Stale lock at $lock. Remove it and retry." >&2
        exit 1
    fi
    sleep 1
done
trap 'rm -f "$lock/pid"; rmdir "$lock"' EXIT
echo $$ > "$lock/pid"

case "$action" in
    down)
        site down
        stop_if_idle
        exit 0
        ;;
    uninstall)
        site down --volumes --rmi local
        infra up --wait postgres storage
        remove_data
        stop_if_idle
        exit 0
        ;;
esac

just _env-files
settings=$(launch config --environment)
setting() { printf '%s\n' "$settings" | sed -n "s/^$1=//p"; }
DEV_ID=$(setting DEV_ID)
SITE_DB_PASSWORD=$(setting SITE_DB_PASSWORD)
SITE_STORAGE_SECRET=$(setting SITE_STORAGE_SECRET)
export DEV_ID SITE_DB_PASSWORD SITE_STORAGE_SECRET
for key in "$SITE_DB_PASSWORD" "$SITE_STORAGE_SECRET"; do
    printf '%s\n' "$key" | grep -Eq '^[a-f0-9-]{36}$' || { echo 'Invalid .env.credentials' >&2; exit 1; }
done
case "$(setting SEED)" in init|dev|none|'') ;; *) echo 'Choose SEED=init, dev or none.' >&2; exit 1 ;; esac

# One-off jobs must preserve the active server's domain and bucket CORS.
running=$(site ps -q --status running web)
if [ -n "$running" ] && [ "$action" != up ] && [ "$action" != start ]; then
    name=$(docker inspect -f '{{.Name}}' "$running")
    DEV_ID=${name#*/}
    DEV_ID=${DEV_ID%.web.localhost.internal}
fi
if ! printf '%s\n' "$DEV_ID" | grep -Eq '^[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?$'; then
    echo 'Set DEV_ID to a lowercase DNS label like infra.' >&2
    exit 1
fi
owner=$(docker inspect --type container --format '{{index .Config.Labels "com.docker.compose.project"}}' \
    "$DEV_ID.web.localhost.internal" 2>/dev/null || true)
if [ -n "$owner" ] && [ "$owner" != "$project" ]; then
    echo "$DEV_ID is already in use. Set a different DEV_ID in .env.development." >&2
    exit 1
fi

case "$action" in
    up|start)
        infra up --build --quiet-build --wait
        just proxy-ca
        ;;
    *) infra up --wait ;;
esac
if [ "$action" = reset ]; then
    site stop web
    remove_data
fi
database false
bucket create

case "$action" in
    up) launch up --build --wait web ;;
    build|db:push) job "$action" "$@" ;;
    start)
        job preview
        SITE_WEB_COMMAND=start launch up --force-recreate --wait web
        ;;
    seed|reset)
        if [ "$action" = seed ] && [ -n "$running" ]; then
            site exec -T web sh scripts/local/web.sh seed "$1"
            site stop web
        else
            job seed "$1"
        fi
        if [ -n "$running" ]; then
            if [ "$(docker inspect -f '{{index .Config.Cmd 0}}' "$running")" = start ]; then job preview; fi
            site start --wait web
        fi
        ;;
esac
