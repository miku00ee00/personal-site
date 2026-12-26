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

_test-rust *args:
    cargo test --locked --workspace "$@"

# Install the Wasm target and CLI
[group('rust')]
wasm-setup:
    rustup target add wasm32-unknown-unknown
    id=$(cargo pkgid --locked wasm-bindgen) && \
        cargo install --locked --root target/tools --bin wasm-bindgen --version "${id##*@}" wasm-bindgen-cli

# Build standalone Wasm bindings
[group('rust')]
wasm:
    cargo build --locked --release --target wasm32-unknown-unknown -p repo-commands-wasm
    target/tools/bin/wasm-bindgen --target web --out-dir target/wasm --out-name commands \
        target/wasm32-unknown-unknown/release/repo_commands_wasm.wasm
