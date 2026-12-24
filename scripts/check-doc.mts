import { execFileSync } from "node:child_process";
import { lstatSync, readFileSync } from "node:fs";
import { posix } from "node:path";

import type { Nodes, Link, LinkReference } from "mdast";
import { fromMarkdown } from "mdast-util-from-markdown";

const entry = "README.md";
const markdown = /\.(?:md|mdx|markdown)$/i;

// Only rendered links count. Definitions, images and code examples cannot
// make a page reachable on their own.
const markdownLinks = (source: string) => {
  const definitions = new Map<string, string>();
  const links: (Link | LinkReference)[] = [];
  const visit = (node: Nodes) => {
    if (node.type === "definition" && !definitions.has(node.identifier))
      definitions.set(node.identifier, node.url);
    if (node.type === "link" || node.type === "linkReference") links.push(node);
    if ("children" in node) node.children.forEach(visit);
  };
  visit(fromMarkdown(source));
  return links.map((node) => ({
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
  const reached = new Set([entry]);
  // Set iteration also visits newly added paths, once each even in cycles.
  for (const page of reached) {
    for (const { url, line } of markdownLinks(readFileSync(page, "utf8"))) {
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
      if (docs.has(doc)) reached.add(doc);
      else if (markdown.test(target))
        errors.add(`${page}:${line} missing document ${target}`);
    }
  }
  for (const doc of docs) {
    if (!reached.has(doc)) errors.add(`Unreachable from ${entry}: ${doc}`);
  }
};

const errors = new Set<string>();
checkDocs(errors);
if (errors.size) {
  console.error([...errors].join("\n"));
  process.exitCode = 1;
}
