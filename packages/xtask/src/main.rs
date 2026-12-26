use std::{
    env,
    fmt::Write,
    fs,
    path::{Path, PathBuf},
    process::Command,
};

use anyhow::{Result, ensure};
use sha2::{Digest, Sha256};
use wasm_bindgen_cli_support::Bindgen;

const MODULES: &[(&str, &[&str])] = &[("wc", &["command-core", "commands"]), ("snake", &[])];
const TARGET: &str = "wasm32-unknown-unknown";

fn main() -> Result<()> {
    let mut args = env::args().skip(1);
    let selection = args.next().unwrap_or_else(|| "all".into());
    let check = selection == "--check";
    ensure!(
        args.next().is_none()
            && (check || selection == "all" || MODULES.iter().any(|(name, _)| *name == selection)),
        "Usage: cargo wasm [all|<module>|--check]"
    );
    env::set_current_dir(Path::new(env!("CARGO_MANIFEST_DIR")).join("../.."))?;

    for &(name, dependencies) in MODULES {
        if !check && selection != "all" && selection != name {
            continue;
        }
        let package = format!("{name}-wasm");
        let out = Path::new("packages").join(&package).join("pkg");
        if !check {
            build(&package, &out)?;
        }
        let digest = checksum(&package, dependencies, &out)?;
        let stamp = out.join("checksum");
        if check {
            ensure!(
                fs::read_to_string(&stamp).is_ok_and(|s| s == digest),
                "Stale Wasm files. Run 'cargo wasm {name}' and include {}.",
                out.display()
            );
        } else {
            fs::write(stamp, digest)?;
        }
    }
    Ok(())
}

fn build(package: &str, out: &Path) -> Result<()> {
    let crate_name = format!("repo-{package}");
    let sysroot = Command::new("rustc")
        .args(["--print", "sysroot"])
        .output()?;
    ensure!(sysroot.status.success(), "Cannot locate Rust sysroot");
    // Avoid embedding local paths in browser-visible panic messages.
    let mut remaps = vec![];
    if let Some(home) = env::home_dir() {
        remaps.push(format!("--remap-path-prefix={}=/home", home.display()));
    }
    remaps.push(format!(
        "--remap-path-prefix={}=/workspace",
        env::current_dir()?.display()
    ));
    remaps.push(format!(
        "--remap-path-prefix={}=/rust",
        String::from_utf8(sysroot.stdout)?.trim()
    ));
    let status = Command::new(env!("CARGO"))
        .env("CARGO_ENCODED_RUSTFLAGS", remaps.join("\x1f"))
        .args([
            "build",
            "--locked",
            "--release",
            "--target-dir",
            "target",
            "--target",
            TARGET,
            "-p",
            &crate_name,
        ])
        .status()?;
    ensure!(status.success(), "Failed to build {crate_name}");
    let binary = format!(
        "target/{TARGET}/release/{}.wasm",
        crate_name.replace('-', "_")
    );
    Bindgen::new()
        .web(true)?
        .input_path(binary)
        .out_name("index")
        .typescript(true)
        .remove_name_section(true)
        .omit_default_module_path(false)
        .generate(out)
}

fn collect_files(dir: &Path, files: &mut Vec<PathBuf>) -> Result<()> {
    for entry in fs::read_dir(dir)? {
        let entry = entry?;
        if entry.file_type()?.is_dir() {
            collect_files(&entry.path(), files)?;
        } else if entry.file_name() != "checksum" {
            files.push(entry.path());
        }
    }
    Ok(())
}

fn checksum(package: &str, dependencies: &[&str], out: &Path) -> Result<String> {
    let mut files = vec!["Cargo.toml".into(), "Cargo.lock".into()];
    for name in [package, "xtask"]
        .into_iter()
        .chain(dependencies.iter().copied())
    {
        let dir = Path::new("packages").join(name);
        files.push(dir.join("Cargo.toml"));
        collect_files(&dir.join("src"), &mut files)?;
    }
    collect_files(out, &mut files)?;
    files.sort();
    let mut hash = Sha256::new();
    for path in files {
        hash.update(path.to_string_lossy().replace('\\', "/"));
        hash.update([0]);
        hash.update(fs::read(&path)?);
    }
    let mut digest = String::new();
    for byte in hash.finalize() {
        write!(digest, "{byte:02x}")?;
    }
    digest.push('\n');
    Ok(digest)
}
