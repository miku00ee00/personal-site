use wasm_bindgen::prelude::*;

#[wasm_bindgen(getter_with_clone)]
pub struct Output {
    #[wasm_bindgen(readonly)]
    pub stdout: String,
    #[wasm_bindgen(readonly)]
    pub stderr: String,
    #[wasm_bindgen(readonly, js_name = exitCode)]
    pub exit_code: u8,
}

#[wasm_bindgen]
pub fn run(name: &str, args: Vec<String>, stdin: &str) -> Output {
    let output = repo_commands::run(name, &args, stdin.as_bytes());
    Output {
        stdout: output.stdout,
        stderr: output.stderr,
        exit_code: output.exit_code,
    }
}
