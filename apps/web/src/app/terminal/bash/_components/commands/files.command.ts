import { withWasm } from "#modules/wasm/loader.browser";

import { readOutput } from "../wasm.browser";
import { defineCommand } from "./command.helper";
import { noInput, withFlags } from "./input.helper";
import { listPath, textFile } from "./path.input";

export const ls = defineCommand({
  name: "ls",
  description: "List files",
  input: listPath(),
  run: ({ entries, arg }) =>
    entries
      ?.map(({ name, directory }) => name + (directory ? "/" : ""))
      .join("  ") ?? arg,
});

export const pwd = defineCommand({
  name: "pwd",
  description: "Print working directory",
  input: noInput(),
  run: (_, { cwd }) => `/${cwd}`,
});

export const cat = defineCommand({
  name: "cat",
  description: "Print the contents of a file",
  input: textFile(),
  run: (text) => text,
});

export const wc = defineCommand({
  name: "wc",
  description: "Count newlines, words, characters or bytes",
  input: withFlags(
    {
      l: "Newlines",
      w: "Whitespace-separated words",
      m: "Unicode characters",
      c: "UTF-8 bytes",
    },
    {
      ...textFile(),
      details: "Defaults to -lwc.\nTry wc -m README.md",
    },
  ),
  run: withWasm(
    () => import("#wasm/wc"),
    (wasm, { flags, value }) => readOutput(wasm.wc(flags, value)),
  ),
});
