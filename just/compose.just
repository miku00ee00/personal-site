# Different checkouts can share a directory name.
export SITE_WORKTREE := replace_regex(sha256(justfile_directory()), '^(.{12}).*', '$1')
export DEV_UID := `id -u`
# Linked worktrees point Git at an absolute path outside the source mount.
export SITE_GIT_DIR := `git rev-parse --path-format=absolute --git-common-dir 2>/dev/null || pwd`
export SITE_INFRA := "dev-proxy-" + replace_regex(sha256(SITE_GIT_DIR), '^(.{12}).*', '$1')
project := "personal-site-" + SITE_WORKTREE
# An invalid local env file must never prevent shutdown or removal.
infra := "docker compose -f compose.infra.yaml --env-file .env.example -p " + SITE_INFRA
compose := "docker compose -f compose.yaml --env-file .env.example -p " + project
manage := "sh scripts/local/manage.sh"

_env-files:
    #!/bin/sh -e
    test -e .env.development || cp .env.example .env.development
    test -e .env.id || echo "DEV_ID={{ replace_regex(uuid(), '^(.{8}).*', '$1') }}" > .env.id
    umask 077
    test -e .env.credentials || printf '%s\n' 'SITE_DB_PASSWORD={{ uuid() }}' 'SITE_STORAGE_SECRET={{ uuid() }}' > .env.credentials

# Export the public certificate for HTTPS trust on this computer
[group('development')]
proxy-ca:
    @{{ infra }} cp caddy:/data/caddy/pki/authorities/local/root.crt ./dev-proxy-ca.pem

# Trust this project's local CA on the browser host
[group('development')]
trust: proxy-ca
    @sh scripts/proxy-trust.sh trust ./dev-proxy-ca.pem

# Remove the exported local CA from the host trust store
[group('development')]
untrust:
    @sh scripts/proxy-trust.sh untrust ./dev-proxy-ca.pem

# Start this worktree's development environment in the background
[group('development')]
up:
    @{{ manage }} up
    @just status

# Stop this worktree and keep its data
[group('development')]
down:
    @{{ manage }} down

status_format := '{{printf "%-11s %s" .Service .Status}}'
name_format := '{{.Name}}'

# Show service health and connection URLs for this worktree
[group('development')]
status:
    #!/bin/sh -e
    echo "Project: {{ project }}"
    {{ infra }} ps --format {{ quote(status_format) }}
    {{ compose }} ps --all --format {{ quote(status_format) }}
    name=$({{ compose }} ps --status running --format {{ quote(name_format) }} web)
    if [ -n "$name" ]; then echo "HTTPS       https://${name%.internal}"; else echo "Web         Stopped"; fi
    if [ -z "$({{ infra }} ps --status running -q caddy)" ]; then echo "Run just up to start services."; exit 0; fi
    echo "Database    postgresql://site_{{ SITE_WORKTREE }}@db.postgres.localhost/site_{{ SITE_WORKTREE }}?sslmode=verify-full&sslrootcert=dev-proxy-ca.pem&hostaddr=127.0.0.1"
    echo "S3 API      https://objects.s3.localhost"
    echo "Bucket      https://objects.s3.localhost/site-{{ SITE_WORKTREE }}"
    echo "Secrets     .env.credentials"
    if [ ! -s dev-proxy-ca.pem ]; then
        echo "Run just proxy-ca to export the local CA."
    elif ! sh scripts/proxy-trust.sh check ./dev-proxy-ca.pem; then
        echo "Run just trust or import dev-proxy-ca.pem if your browser does not trust the local CA."
    fi

# Follow Web or a shared service, e.g. just logs storage
[arg('service', pattern='web|postgres|storage|caddy')]
[group('development')]
logs service="web":
    @{{ if service == "web" { compose } else { infra } }} logs --follow "$1"

# Delete this worktree's environment, including PostgreSQL and S3 data
[confirm("Worktree  " + justfile_directory() + "\nProject   " + project + "\n\n" + """
    This will permanently delete this worktree's PostgreSQL database, role and S3 bucket.
    It will also remove its web container, development image, dependencies and build caches.

    Source files, local env files and other worktrees will stay intact.
    To stop services and keep your data, use 'just down'.

    Uninstall and delete local data? [y/N]""")]
[group('development')]
uninstall:
    @{{ manage }} uninstall
