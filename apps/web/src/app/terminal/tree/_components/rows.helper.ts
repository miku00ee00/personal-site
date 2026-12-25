import { paths } from "#lib/shared/terminal/location.helper";
import type { FileNode } from "#terminal/helpers/files.helper";

export type TreeRow = Readonly<{
  file: FileNode;
  count?: number;
  children?: readonly TreeRow[];
  nextNote?: string;
}>;

// Render and navigate the same rows, including the guestbook's paging control.
export const visibleTree = (
  entries: readonly FileNode[],
  expanded: readonly string[],
  limit: number,
) => {
  const keys = ["/"];
  let directories = 0;
  let files = 0;
  const visit = (file: FileNode): TreeRow => {
    keys.push(file.key);
    if (file.kind !== "directory") {
      if (file.key !== paths.newNote) files++;
      return { file };
    }
    directories++;
    const guestbook = file.key === "guestbook";
    // The local draft precedes published notes and isn't included in the count.
    const count = file.children.length - (guestbook ? 1 : 0);
    if (!expanded.includes(file.key)) return { file, count };
    const visible = guestbook
      ? file.children.slice(0, limit + 1)
      : file.children;
    const children = visible.map(visit);
    const nextNote = file.children[visible.length]?.key;
    if (nextNote) keys.push("more");
    return { file, count, children, nextNote };
  };
  const rows = entries.map(visit);
  const summary = `${directories} ${directories === 1 ? "directory" : "directories"}, ${files} ${files === 1 ? "file" : "files"}`;
  return { rows, keys, summary };
};
