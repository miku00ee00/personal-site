# A directory name alone can collide with another checkout or the old shared stack.
export SITE_WORKTREE := replace_regex(sha256(justfile_directory()), '^(.{12}).*', '$1')
export DEV_UID := `id -u`
# Linked worktrees point Git at an absolute path outside the source mount.
export SITE_GIT_DIR := `git rev-parse --path-format=absolute --git-common-dir 2>/dev/null || pwd`
# Linked worktrees share one local listener and certificate authority.
export DEV_PROXY := "dev-proxy-" + replace_regex(sha256(SITE_GIT_DIR), '^(.{12}).*', '$1')
# Keep signed URLs stable and stay above SeaweedFS's internal service ports.
export SITE_S3_PORT := env('SITE_S3_PORT', shell('echo $((20000 + 0x$1 % 12000))', SITE_WORKTREE))
project := "personal-site-" + SITE_WORKTREE
# A broken local env file must never prevent shutdown or removal.
base := "docker compose -f compose.yaml --env-file .env.example"
proxy := base + " --profile proxy -p " + DEV_PROXY
compose := base + " --profile site -p " + project
launch := compose + " --env-file .env.domain --env-file .env.development"
job := launch + " run --rm --build --quiet-build"
owner_format := '{{index .Config.Labels "com.docker.compose.project"}}'

_env-file mode="job":
    @test -e .env.development || cp .env.example .env.development
    @test -e .env.domain || echo "DEV_DOMAIN={{ replace_regex(uuid(), '^(.{8}).*', '$1') }}.localhost" > .env.domain
    @domain=$({{ launch }} config --environment | sed -n 's/^DEV_DOMAIN=//p'); \
        if [ "$domain" = storage.localhost ] || ! printf '%s\n' "$domain" | grep -Eq '^[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.localhost$'; then \
            echo "Set DEV_DOMAIN to a name like infra.localhost (storage.localhost is reserved)." >&2; exit 1; \
        fi; \
        if [ "$1" = job ]; then exit 0; fi; \
        owner=$(docker inspect --type container --format {{ quote(owner_format) }} "$domain.internal" 2>/dev/null || true); \
        if [ -n "$owner" ] && [ "$owner" != "{{ project }}" ]; then \
            echo "$domain is already in use. Set a different DEV_DOMAIN in .env.development." >&2; exit 1; \
        fi

# Docker reserves the name before the new container is visible to the other checkout.
_caddy +args:
    @output=$({{ proxy }} "$@" 2>&1) || case "$output" in \
        *"Conflict. The container name"*) sleep 1; {{ proxy }} "$@" ;; \
        *) printf '%s\n' "$output" >&2; exit 1 ;; \
    esac

_proxy: (_env-file "site") (_caddy "up" "--wait")

# One-off jobs need the network but must preserve a running site's S3 origins.
_dependencies: _env-file (_caddy "create" "--no-recreate")
    @{{ launch }} up --no-recreate --wait postgres storage

_stop-proxy:
    @sites=$(docker ps -q --filter network={{ DEV_PROXY }}_default --filter label=com.docker.compose.service=web) || exit 1; \
        if [ -z "$sites" ]; then {{ proxy }} down; fi

# Export the public certificate for HTTPS trust on this computer
[group('development')]
proxy-ca:
    @{{ proxy }} cp caddy:/data/caddy/pki/authorities/local/root.crt ./dev-proxy-ca.pem

# Start this worktree's development environment in the background
[group('development')]
up: _proxy
    @{{ launch }} up --build --wait
    @just status

# Remove this worktree's containers and network, keeping its volumes
[group('development')]
down:
    @{{ compose }} down
    @just _stop-proxy

status_row := '{{.Service}}|{{.State}}|{{.Name}}|{{range .Publishers}}{{if .PublishedPort}}{{.PublishedPort}}{{end}}{{end}}|{{.Status}}'

# Show service health and connection URLs for this worktree
[group('development')]
status:
    #!/bin/sh -e
    echo "Project: {{ project }}"
    rows=$({{ compose }} ps --all --format {{ quote(status_row) }})
    if [ -z "$rows" ]; then echo "Stopped"; exit 0; fi
    printf '%s\n' "$rows" | sort -r | while IFS='|' read -r service state name port status; do
        printf '\n%-12s %s\n' "$service" "$status"
        [ "$state" = running ] && [ -n "$port" ] || continue
        case "$service" in
            web)
                echo "  HTTP       http://${name%.internal}"
                echo "  HTTPS      https://${name%.internal}"
                echo "  Next.js    http://localhost:$port"
                ;;
            postgres)
                echo "  Database   postgresql://site@127.0.0.1:$port/personal_site"
                ;;
            storage)
                echo "  S3 API     http://storage.localhost:$port"
                echo "  Bucket     http://storage.localhost:$port/personal-site"
                ;;
        esac
    done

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
