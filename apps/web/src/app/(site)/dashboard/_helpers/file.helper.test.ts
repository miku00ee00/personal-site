import { expect, test } from "vitest";

import {
  displayFileName,
  fileKind,
  folderPrefix,
  makeFilePath,
} from "./file.helper";
import { filePathSchema, folderMarkerSchema } from "./file.schema";

test("isolates duplicate names and removes path separators", () => {
  const a = makeFilePath("a", "../my file.pdf");
  expect(a).not.toContain("/");
  expect(a).not.toBe(makeFilePath("b", "../my file.pdf"));
  expect(a).toMatch(/\.pdf$/);
});

test("keeps root uploads distinct from nested folders", () => {
  expect(makeFilePath("id", "note.txt", "")).toBe("id-note.txt");
  expect(makeFilePath("id", "note.txt", "files/notes")).toBe(
    "files/notes/id-note.txt",
  );
  expect(folderPrefix("")).toBe("");
  expect(folderPrefix("项目/Reports & 资料")).toBe("项目/Reports & 资料/");
});

test("displays existing object keys and removes only the generated ID prefix", () => {
  const path = makeFilePath(
    "81b3c675-2b76-4a94-b83a-7b768997e046",
    "旅行 01.webp",
  );
  expect(displayFileName(path)).toBe("旅行 01.webp");
  expect(displayFileName("reports/2026-01.pdf")).toBe("reports/2026-01.pdf");
  expect(fileKind("reports/Photo.JPG")).toBe("image");
  expect(fileKind("photo.jpg.txt")).toBe("file");
});

test("accepts nested S3 keys and rejects folder markers and traversal", () => {
  expect(filePathSchema.parse("photos/旅行 01.png")).toBe("photos/旅行 01.png");
  for (const path of [
    "",
    "/",
    "dir/",
    "../audio/song",
    "a/../b",
    "a/./b",
    "folder\\key",
  ]) {
    expect(filePathSchema.safeParse(path).success).toBe(false);
  }
});

test("folder markers include their slash in the S3 byte limit", () => {
  const folder = "旅".repeat(341);
  expect(folderMarkerSchema.parse(folder)).toBe(`${folder}/`);
  expect(folderMarkerSchema.safeParse(`${folder}a`).success).toBe(false);
  expect(folderMarkerSchema.safeParse("folder/").success).toBe(false);
  expect(folderMarkerSchema.safeParse("a\u0001b").success).toBe(false);
});
