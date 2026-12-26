import { beforeAll, expect, mock, test } from "bun:test";

import { withWasm } from "#modules/wasm/loader.browser";
import { initSync } from "#wasm/wc";

import { readOutput } from "./wasm.browser";

beforeAll(async () => {
  // Bun cannot fetch the generated module's file URL like a browser.
  const binary = new URL("index_bg.wasm", import.meta.resolve("#wasm/wc"));
  initSync({ module: await Bun.file(binary).bytes() });
});

test("handlers can share a package with different input and output types", async () => {
  const load = () => import("#wasm/wc");
  const count = withWasm(load, (wasm, text: string) =>
    readOutput(wasm.wc([], text)),
  );
  const select = withWasm(load, (wasm, flags: string[]) =>
    readOutput(wasm.wc(flags, "猫　🐾\n")),
  );
  const memory = withWasm(load, (wasm) => wasm.memory);

  expect(await count("")).toBe("0 0 0");
  expect(await select(["-lmwc"])).toBe("1 2 4 11");
  expect(await select(["-x"])).toContain("wc: invalid option");
  expect(await memory()).toBeInstanceOf(WebAssembly.Memory);
});

test("Wasm loads lazily and cancelling during initialization skips execution", async () => {
  const controller = new AbortController();
  const load = mock(() => import("#wasm/wc"));
  const execute = mock(
    (_wasm: unknown, _input: void, _context: { signal: AbortSignal }) => 42,
  );
  const run = withWasm(load, execute);
  expect(load).not.toHaveBeenCalled();
  const pending = run(undefined, { signal: controller.signal });
  controller.abort();
  expect(await pending).toBeUndefined();
  expect(execute).not.toHaveBeenCalled();
});

test("readOutput frees the result even if reading it fails", () => {
  const free = mock(() => {});
  expect(() =>
    readOutput({
      get stdout(): string {
        throw new Error("Cannot read output");
      },
      stderr: "",
      exitCode: 0,
      free,
    }),
  ).toThrow("Cannot read output");
  expect(free).toHaveBeenCalledTimes(1);
});
