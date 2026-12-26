import { ROUTES } from "#modules/routes/routes.const";
import { paths } from "#modules/routes/terminal/location.helper";
import type { Entry } from "#terminal/helpers/filesystem.type";
import { visibleRows, type TreeRow } from "#terminal/helpers/tree.helper";

export type DirectoryRow = TreeRow<Entry> &
  Readonly<{
    prefix: string;
    emptyPrefix?: string;
  }>;

const root: DirectoryRow = {
  node: { kind: "link", key: "/", name: "/", siteHref: ROUTES.HOME },
  parentKey: null,
  depth: 0,
  last: true,
  expanded: false,
  prefix: "",
};

export const directoryRows = (
  entries: readonly Entry[],
  expanded: readonly string[],
) => {
  const rows: DirectoryRow[] = [root];
  const indents = [""];
  for (const row of visibleRows(entries, new Set(expanded))) {
    const { node, depth, last } = row;
    const prefix = indents[depth] + (last ? "└── " : "├── ");
    indents[depth + 1] = indents[depth] + (last ? "    " : "│   ");
    const emptyPrefix =
      row.expanded && node.kind === "directory" && !node.children.length
        ? `${indents[depth + 1]}└── `
        : undefined;
    rows.push({ ...row, prefix, emptyPrefix });
  }
  return rows;
};

// The local draft opens the editor and isn't a published note.
export const isDraft = (node: Entry) => node.key === paths.newNote;

export const summary = (rows: readonly DirectoryRow[]) => {
  let directories = 0;
  let files = 0;
  for (const row of rows) {
    if (row.node.kind === "directory") directories++;
    else if (row !== root && row.node.kind !== "program" && !isDraft(row.node))
      files++;
  }
  return `${directories} ${directories === 1 ? "directory" : "directories"}, ${files} ${files === 1 ? "file" : "files"}`;
};
