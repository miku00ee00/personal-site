import { execFileSync } from "node:child_process";
import { lstatSync, readFileSync } from "node:fs";
import { posix } from "node:path";

import type { Nodes, Link, LinkReference } from "mdast";
import { fromMarkdown } from "mdast-util-from-markdown";

const entry = "README.md";
const markdown = /\.(?:md|mdx|markdown)$/i;

// Only links in the README's Documentation list count as index entries.
const markdownLinks = (source: string) => {
  const definitions = new Map<string, string>();
  const links: { node: Link | LinkReference; indexed: boolean }[] = [];
  const visit = (node: Nodes, indexed: boolean) => {
    if (node.type === "definition" && !definitions.has(node.identifier))
      definitions.set(node.identifier, node.url);
    if (node.type === "link" || node.type === "linkReference")
      links.push({ node, indexed });
    if ("children" in node)
      node.children.forEach((child) => visit(child, indexed));
  };
  let inIndex = false;
  for (const block of fromMarkdown(source).children) {
    if (block.type === "heading" && block.depth <= 2) {
      const title = block.children.at(0);
      inIndex =
        block.depth === 2 &&
        title?.type === "text" &&
        title.value === "Documentation";
    }
    visit(block, inIndex && block.type === "list");
  }
  return links.map(({ node, indexed }) => ({
    indexed,
    url: node.type === "link" ? node.url : definitions.get(node.identifier),
    line: node.position?.start.line ?? 1,
  }));
};

const checkDocs = (errors: Set<string>) => {
  // Include new pages and skip files pending deletion.
  const files = execFileSync(
    "git",
    ["ls-files", "-z", "--cached", "--others", "--exclude-standard"],
    { encoding: "utf8" },
  );
  const docs = new Set(
    files
      .split("\0")
      .filter(
        (path) =>
          markdown.test(path) &&
          lstatSync(path, { throwIfNoEntry: false })?.isFile(),
      ),
  );
  if (!docs.has(entry)) {
    errors.add(`Missing documentation entry point ${entry}`);
    return;
  }
  const listed = new Set<string>();
  for (const page of docs) {
    for (const { url, line, indexed } of markdownLinks(
      readFileSync(page, "utf8"),
    )) {
      if (!url || /^(?:[a-z][a-z0-9+.-]*:|\/\/|[?#])/i.test(url)) continue;
      let path: string;
      try {
        path = decodeURIComponent(url.split(/[?#]/, 1)[0]);
      } catch {
        errors.add(`${page}:${line} invalid link encoding in ${url}`);
        continue;
      }
      const target = path.startsWith("/")
        ? posix.normalize(path).slice(1)
        : posix.join(posix.dirname(page), path);
      const doc = markdown.test(target) ? target : posix.join(target, entry);
      if (page === entry && indexed && docs.has(doc)) listed.add(doc);
      if (markdown.test(target) && !docs.has(doc))
        errors.add(`${page}:${line} missing document ${target}`);
    }
  }
  for (const doc of docs) {
    if (!listed.has(doc))
      errors.add(`Missing from ${entry} under ## Documentation: ${doc}`);
  }
  if (!errors.size)
    console.log(
      `Checked ${docs.size} Markdown files against the ${entry} index.`,
    );
};

const errors = new Set<string>();
checkDocs(errors);
if (errors.size) {
  console.error([...errors].join("\n"));
  process.exitCode = 1;
}
