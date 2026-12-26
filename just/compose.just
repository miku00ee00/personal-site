# Different checkouts can share a directory name.
export SITE_WORKTREE := replace_regex(sha256(justfile_directory()), '^(.{12}).*', '$1')
export DEV_UID := `id -u`
# Linked worktrees point Git at an absolute path outside the source mount.
export SITE_GIT_DIR := `git rev-parse --path-format=absolute --git-common-dir 2>/dev/null || pwd`
# Linked worktrees share one local listener and certificate authority.
export DEV_PROXY := "dev-proxy-" + replace_regex(sha256(SITE_GIT_DIR), '^(.{12}).*', '$1')
project := "personal-site-" + SITE_WORKTREE
# A broken local env file must never prevent shutdown or removal.
base := "docker compose -f compose.yaml --env-file .env.example"
proxy := base + " --profile proxy -p " + DEV_PROXY
compose := base + " --profile site -p " + project
launch := compose + " --env-file .env.id --env-file .env.development"
job := launch + " run --rm --build --quiet-build"
owner_format := '{{index .Config.Labels "com.docker.compose.project"}}'

_env-file:
    #!/bin/sh -e
    test -e .env.development || cp .env.example .env.development
    test -e .env.id || echo "DEV_ID={{ replace_regex(uuid(), '^(.{8}).*', '$1') }}" > .env.id
    id=$({{ launch }} config --environment | sed -n 's/^DEV_ID=//p')
    if ! printf '%s\n' "$id" | grep -Eq '^[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?$'; then
        echo "Set DEV_ID to a lowercase DNS label like infra." >&2
        exit 1
    fi
    owner=$(docker inspect --type container --format {{ quote(owner_format) }} "$id.postgres.localhost.internal" 2>/dev/null || true)
    if [ -n "$owner" ] && [ "$owner" != "{{ project }}" ]; then
        echo "$id is already in use. Set a different DEV_ID in .env.development." >&2
        exit 1
    fi

# Docker reserves the name before the new container is visible to the other checkout.
_caddy +args:
    @output=$({{ proxy }} "$@" 2>&1) || case "$output" in \
        *"Conflict. The container name"*) sleep 1; {{ proxy }} "$@" ;; \
        *) printf '%s\n' "$output" >&2; exit 1 ;; \
    esac

_proxy: _env-file (_caddy "up" "--build" "--quiet-build" "--wait") proxy-ca
    @{{ launch }} up --wait postgres storage

# One-off jobs need the network but must preserve a running site's S3 origins.
_dependencies: _env-file (_caddy "create" "--no-recreate")
    @{{ launch }} up --no-recreate --wait postgres storage

_stop-proxy:
    @sites=$(docker ps -q --filter network={{ DEV_PROXY }}_default --filter network={{ DEV_PROXY }}_backends --filter 'name=\.localhost\.internal$') || exit 1; \
        if [ -z "$sites" ]; then {{ proxy }} down; fi

# Export the public certificate for HTTPS trust on this computer
[group('development')]
proxy-ca:
    @{{ proxy }} cp caddy:/data/caddy/pki/authorities/local/root.crt ./dev-proxy-ca.pem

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
up: _proxy
    @{{ launch }} up --build --wait web
    @just status

# Remove this worktree's containers and network, keeping its volumes
[group('development')]
down:
    @{{ compose }} down
    @just _stop-proxy

status_row := '{{.Service}}|{{.State}}|{{.Name}}|{{.Status}}'

# Show service health and connection URLs for this worktree
[group('development')]
status:
    #!/bin/sh -e
    echo "Project: {{ project }}"
    rows=$({{ compose }} ps --all --format {{ quote(status_row) }})
    if [ -z "$rows" ]; then echo "Stopped"; exit 0; fi
    proxy=$(docker ps -q --filter label=com.docker.compose.project={{ DEV_PROXY }} --filter publish=5432)
    printf '%s\n' "$rows" | sort -r | while IFS='|' read -r service state name status; do
        case "$name" in *.localhost.internal) ;; *) continue ;; esac
        printf '\n%-12s %s\n' "$service" "$status"
        [ "$state" = running ] && [ -n "$proxy" ] || continue
        host=${name%.internal}
        case "$service" in
            web)
                echo "  HTTPS      https://$host"
                ;;
            postgres)
                # Keep SNI even on systems whose resolver lacks *.localhost support.
                echo "  Database   postgresql://site@$host/personal_site?sslmode=verify-full&sslrootcert=dev-proxy-ca.pem&hostaddr=127.0.0.1"
                ;;
            storage)
                echo "  S3 API     https://$host"
                echo "  Bucket     https://$host/personal-site"
                ;;
        esac
    done
    if [ -z "$proxy" ]; then
        echo "Run just up to start the TLS proxy."
    elif [ ! -s dev-proxy-ca.pem ]; then
        echo "Run just proxy-ca to export the local CA."
    elif ! sh scripts/proxy-trust.sh check ./dev-proxy-ca.pem; then
        echo
        echo "Run just trust or import dev-proxy-ca.pem if your browser does not trust the local CA."
    fi

# Follow all services or select one, e.g. just logs web
[group('development')]
logs *services:
    @{{ compose }} logs --follow "$@"

# Delete this worktree's environment, including PostgreSQL and S3 data
[confirm("Worktree  " + justfile_directory() + "\nProject   " + project + "\n\n" + """
    This will permanently delete the PostgreSQL database and all S3 files.
    It will also remove containers, the network, the development image,
    installed dependencies and build caches.

    Source files, local env files and other worktrees will stay intact.
    The shared proxy keeps its certificates.
    To stop services and keep your data, use 'just down'.

    Uninstall and delete local data? [y/N]""")]
[group('development')]
uninstall:
    @{{ compose }} down --volumes --rmi local
    @just _stop-proxy
