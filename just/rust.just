# Run a Rust command locally
[arg('args', help='Command arguments, e.g. just run wc -l < README.md.')]
[arg('command', help='Command name, e.g. wc.')]
[group('rust')]
[no-exit-message]
run command *args:
    @cargo run --quiet --locked -p repo-commands -- "$@"

_check-rust:
    cargo fmt --all --check
    cargo clippy --locked --workspace --all-targets -- -D warnings
    cargo wasm --check

_test-rust *args:
    cargo test --locked --workspace "$@"

# Install the Wasm target
[group('rust')]
wasm-setup:
    rustup target add wasm32-unknown-unknown

# Build all browser modules or select one, e.g. just wasm wc
[group('rust')]
wasm module="all":
    cargo wasm "$1"
