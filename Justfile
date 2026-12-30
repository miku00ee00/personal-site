set positional-arguments

# CI provisions its own toolchain.
runner := if env("GITHUB_ACTIONS", "") == "true" { "" } else { compose + " exec -T web " }
pnpm := runner + "pnpm"
cargo := runner + "cargo"
scopes := "all|web|rust"

# List tasks or try 'just help up'
[arg('command', help='Task name, e.g. just help test')]
[default]
[group('development')]
[no-exit-message]
help command="":
    @just {{ if command == "" { "--list --unsorted" } else { "--usage=" + quote(command) } }}

# Check the repository or one workspace
[arg('scope', pattern=scopes, help='Omit for all checks, including docs. Try just check web or just check rust.')]
[group('verification')]
check scope="all":
    @just _check-{{ scope }}

# Run all tests or select web or rust
[arg('args', help='Pass filters to the selected runner, e.g. just test web counters.atom or just test rust wc.')]
[arg('scope', pattern=scopes, help='Omit to run both workspaces.')]
[group('verification')]
test scope="all" *args:
    @shift && just --one _test-{{ scope }} "$@"

_check-all: _check-repo _check-web _check-rust

_test-all: _test-repo _test-web _test-rust

import 'just/compose.just'
import 'just/repo.just'
import 'just/web.just'
import 'just/rust.just'
