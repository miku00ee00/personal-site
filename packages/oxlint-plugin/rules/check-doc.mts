import { execFileSync } from "node:child_process";
import { lstatSync, readFileSync } from "node:fs";
import { dirname, join, posix } from "node:path";

import type { Nodes, Link, LinkReference } from "mdast";
import { fromMarkdown } from "mdast-util-from-markdown";
import type { RuleTester } from "oxlint/plugins-dev";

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

const checkDocs = (root: string) => {
  const errors = new Set<string>();
  // Include new pages and skip files pending deletion.
  const files = execFileSync(
    "git",
    ["ls-files", "-z", "--cached", "--others", "--exclude-standard"],
    { cwd: root, encoding: "utf8" },
  );
  const docs = new Set(
    files
      .split("\0")
      .filter(
        (path) =>
          markdown.test(path) &&
          lstatSync(join(root, path), { throwIfNoEntry: false })?.isFile(),
      ),
  );
  if (!docs.has(entry)) {
    return errors.add(`Missing documentation entry point ${entry}`);
  }
  const reached = new Set([entry]);
  // Set iteration also visits newly added paths, once each even in cycles.
  for (const page of reached) {
    const source = readFileSync(join(root, page), "utf8");
    for (const { url, line } of markdownLinks(source)) {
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
  return errors;
};

export const checkDoc: Parameters<RuleTester["run"]>[1] = {
  create: (context) => ({
    Program() {
      for (const message of checkDocs(dirname(context.filename))) {
        context.report({ loc: { line: 1, column: 0 }, message });
      }
    },
  }),
};
