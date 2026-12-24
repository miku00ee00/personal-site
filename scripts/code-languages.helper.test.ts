import { expect, test } from "bun:test";

import { spawn } from "bun";
import { bundledLanguagesInfo } from "shiki/langs";

test("editor language metadata matches the server without requiring ESM or bundling grammar loaders", async () => {
  const child = spawn(
    [
      "node",
      "--no-experimental-require-module",
      "--input-type=module",
      "-e",
      `import { languageOptions } from "./scripts/code-languages.helper.cjs";
       console.log(JSON.stringify(await languageOptions()));`,
    ],
    { stdout: "pipe", stderr: "pipe" },
  );
  const [code, output, error] = await Promise.all([
    child.exited,
    new Response(child.stdout).text(),
    new Response(child.stderr).text(),
  ]);
  expect(code, error).toBe(0);
  expect(JSON.parse(output)).toEqual(
    bundledLanguagesInfo.map(({ id, name, aliases }) => ({
      id,
      name,
      aliases: aliases ?? [],
    })),
  );
});
