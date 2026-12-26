use repo_command_core::{Input, Output};
use std::io::BufRead;

mod wc;

pub fn wc(args: &[String], mut stdin: impl BufRead) -> Output {
    wc::run(Input {
        args,
        stdin: &mut stdin,
    })
}

pub fn run(name: &str, args: &[String], stdin: impl BufRead) -> Output {
    match name {
        "wc" => wc(args, stdin),
        _ => Output::error(127, format!("{name}: command not found\n")),
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn unknown_command() {
        let result = run("missing", &[], std::io::empty());
        assert_eq!(result.exit_code, 127);
        assert_eq!(result.stderr, "missing: command not found\n");
        assert!(result.stdout.is_empty());
    }
}
