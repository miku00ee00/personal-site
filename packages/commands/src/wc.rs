use repo_command_core::{Input, Output};

const USAGE: &str = "Usage: wc [-lwmc]\nRead UTF-8 text from standard input.\n\
    -l  Newlines\n-w  Words\n-m  Characters\n-c  Bytes\n";

pub fn run(Input { args, stdin }: Input<'_>) -> Output {
    let mut selected = String::new();
    for arg in args {
        if arg == "--help" {
            return Output::success(USAGE.into());
        }
        let Some(flags) = arg.strip_prefix('-') else {
            return Output::error(2, format!("wc: expected standard input\n{USAGE}"));
        };
        if let Some(flag) = flags.chars().find(|&flag| !"lwmc".contains(flag)) {
            return Output::error(2, format!("wc: invalid option -- {flag}\n{USAGE}"));
        }
        selected.push_str(flags);
    }
    if selected.is_empty() {
        selected.push_str("lwc");
    }

    let (mut lines, mut words, mut chars, mut bytes) = (0usize, 0, 0, 0);
    let mut line = String::new();
    loop {
        line.clear();
        match stdin.read_line(&mut line) {
            Ok(0) => break,
            Ok(size) => bytes += size,
            Err(error) => return Output::error(1, format!("wc: {error}\n")),
        }
        lines += usize::from(line.ends_with('\n'));
        words += line.split_whitespace().count();
        chars += line.chars().count();
    }
    let counts = [('l', lines), ('w', words), ('m', chars), ('c', bytes)]
        .into_iter()
        .filter(|(flag, _)| selected.contains(*flag))
        .map(|(_, count)| count.to_string())
        .collect::<Vec<_>>();
    Output::success(format!("{}\n", counts.join(" ")))
}

#[cfg(test)]
mod tests {
    use super::*;

    fn wc(args: &[&str], stdin: &str) -> Output {
        let args = args.iter().map(|arg| arg.to_string()).collect::<Vec<_>>();
        crate::run("wc", &args, stdin.as_bytes())
    }

    #[test]
    fn defaults_to_lines_words_and_bytes() {
        assert_eq!(wc(&[], "").stdout, "0 0 0\n");
        assert_eq!(wc(&[], "one\ttwo\nthree").stdout, "1 3 13\n");
    }

    #[test]
    fn counts_unicode_scalars_and_utf8_bytes_separately() {
        assert_eq!(wc(&["-cm", "-w"], "猫\u{3000}🐾\n").stdout, "2 4 11\n");
    }

    #[test]
    fn combines_flags_once_in_output_order() {
        assert_eq!(wc(&["-wl", "-l"], "a\r\nb").stdout, "1 2\n");
    }

    #[test]
    fn reports_usage_errors_on_stderr() {
        for arg in ["-x", "file.txt"] {
            let output = wc(&[arg], "");
            assert_eq!(output.exit_code, 2);
            assert!(output.stdout.is_empty());
            assert!(output.stderr.contains(USAGE));
        }
    }

    #[test]
    fn validates_options_before_reading_input() {
        let invalid_utf8 = &[0xff][..];
        let help = crate::run("wc", &["--help".into()], invalid_utf8);
        assert_eq!(help, Output::success(USAGE.into()));
        let failure = crate::run("wc", &[], invalid_utf8);
        assert_eq!(failure.exit_code, 1);
        assert!(failure.stdout.is_empty());
        assert!(!failure.stderr.is_empty());
    }
}
