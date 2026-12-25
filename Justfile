set positional-arguments

local := "bun --env-file=.env.example --env-file=.env.development run"

[private]
default:
    @just --list --unsorted

[group('web')]
install:
    bun install --frozen-lockfile

# Start Next.js on the host
[group('web')]
dev *args:
    @{{ local }} dev "$@"

# Build with local settings for a production preview
[group('web')]
build *args:
    @{{ local }} build "$@"

# Serve the local build
[group('web')]
start *args:
    @{{ local }} start "$@"

# Check the Rust and Bun workspaces
[group('checks')]
check: rust-check
    just --fmt --check
    bun run check

# Run the Rust and Bun tests
[group('checks')]
test: rust-test
    bun run test

[group('checks')]
fmt *paths:
    bun run fmt -- "$@"

[group('checks')]
fmt-fix +paths:
    bun run fmt:fix -- "$@"

[group('checks')]
lint:
    bun run lint

[group('checks')]
lint-fix +paths:
    bun run lint:fix -- "$@"

[group('checks')]
typecheck:
    bun run typecheck

[group('checks')]
check-doc:
    bun run check-doc

# Start PostgreSQL and S3
[group('data')]
services:
    docker compose up --wait postgres storage

# Apply the schema to the configured database
[group('data')]
db-push:
    {{ local }} db:push

# Replace existing data with the welcome entries
[confirm('Erase site data in DATABASE_URL and restore welcome entries?')]
[group('data')]
db-reset:
    {{ local }} db:reset

# Replace existing data with sample content
[confirm('Erase site data in DATABASE_URL and load sample content?')]
[group('data')]
db-seed:
    {{ local }} db:seed

# Upload missing built-in tracks to the configured bucket
[group('data')]
storage-audio:
    {{ local }} storage:audio

# Run a Rust command locally, e.g. just run wc -l < README.md
[group('rust')]
[no-exit-message]
run command *args:
    @cargo run --quiet --locked -p repo-commands -- "$@"

[group('rust')]
rust-check:
    cargo fmt --all --check
    cargo clippy --locked --workspace --all-targets -- -D warnings

[group('rust')]
rust-test:
    cargo test --locked --workspace

# Install the Wasm target and the CLI version from Cargo.lock
[group('rust')]
wasm-setup:
    rustup target add wasm32-unknown-unknown
    id=$(cargo pkgid --locked wasm-bindgen) && \
        cargo install --locked --root target/tools --bin wasm-bindgen --version "${id##*@}" wasm-bindgen-cli

# Build standalone bindings outside the web app
[group('rust')]
wasm:
    cargo build --locked --release --target wasm32-unknown-unknown -p repo-commands-wasm
    target/tools/bin/wasm-bindgen --target web --out-dir target/wasm --out-name commands \
        target/wasm32-unknown-unknown/release/repo_commands_wasm.wasm
