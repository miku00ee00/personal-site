import { resolveFile } from "#modules/routes/terminal/location.helper";
import type { Entry, FileEntry } from "#terminal/helpers/filesystem.type";

type ShellFile = Pick<FileEntry, "key" | "name">;
export type ShellEntry = { name: string; directory?: true; file?: ShellFile };
export type FileSystem = Map<string, ShellEntry[]>;

// URLs keep stable IDs. The shell also accepts readable, unambiguous names.
export const fileSystem = (files: readonly Entry[]): FileSystem => {
  const directories: FileSystem = new Map();
  const visit = (key: string, children: readonly Entry[]) => {
    const used = new Set<string>();
    const entries = children.map((file): ShellEntry => {
      const base = file.key.split("/").at(-1) ?? "";
      let name = base;
      const resource = file.kind === "file" ? resolveFile(file.key) : undefined;
      if (resource && "id" in resource) {
        const stem = file.name
          .replace(/\.md$/iu, "")
          .replace(/[^\p{L}\p{M}\p{N}_.-]+/gu, "-")
          .replace(/^-+|-+$/gu, "")
          .slice(0, 100);
        name = `${stem || base}.md`;
        let n = 2;
        while (used.has(name)) name = `${stem || base}-${n++}.md`;
      }
      used.add(name);
      if (file.kind === "directory") {
        visit(file.key, file.children);
        return { name, directory: true };
      }
      return file.kind === "file"
        ? { name, file: { key: file.key, name: file.name } }
        : { name };
    });
    directories.set(key, entries);
  };
  visit("", files);
  return directories;
};

export const absolute = (cwd: string, path: string) => {
  const parts =
    path.startsWith("/") || path.startsWith("~/") || path === "~"
      ? []
      : cwd.split("/").filter(Boolean);
  for (const part of path.split("/")) {
    if (part === "..") parts.pop();
    else if (part && part !== "." && part !== "~") parts.push(part);
  }
  return parts.join("/");
};

export const lookup = (fs: FileSystem, key: string) => {
  const slash = key.lastIndexOf("/");
  const name = key.slice(slash + 1);
  const entries = fs.get(slash < 0 ? "" : key.slice(0, slash));
  return (
    entries?.find((entry) => entry.name === name || entry.file?.key === key) ??
    entries?.find((entry) => entry.file?.name === name)
  );
};
