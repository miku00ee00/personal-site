use std::{env, io, process::ExitCode};

fn main() -> ExitCode {
    let mut args = env::args().skip(1);
    let Some(name) = args.next() else {
        eprintln!("Usage: just run <command> [args...]");
        return ExitCode::from(2);
    };
    let args = args.collect::<Vec<_>>();
    let output = repo_commands::run(&name, &args, io::stdin().lock());
    print!("{}", output.stdout);
    eprint!("{}", output.stderr);
    ExitCode::from(output.exit_code)
}
