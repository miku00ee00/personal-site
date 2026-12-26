import { expect, test } from "bun:test";

import { visibleRows } from "./tree.helper";

type Menu = { key: string; title: string; children?: Menu[] };
const menus: Menu[] = [
  {
    key: "a",
    title: "Main",
    children: [
      { key: "b", title: "More", children: [{ key: "c", title: "About" }] },
      { key: "d", title: "Empty", children: [] },
    ],
  },
  { key: "e", title: "Contact" },
];

test("tree order and parentage follow structure regardless of key format", () => {
  const rows = visibleRows(menus, new Set(["a", "b", "c", "d"]));
  expect(
    rows.map(({ node, parentKey, depth, last, expanded }) => [
      node.title,
      parentKey,
      depth,
      last,
      expanded,
    ]),
  ).toEqual([
    ["Main", null, 0, false, true],
    ["More", "a", 1, false, true],
    ["About", "b", 2, true, false],
    ["Empty", "a", 1, true, true],
    ["Contact", null, 0, true, false],
  ]);
  const closed = visibleRows(menus, new Set(["b"]));
  expect(closed.map(({ node }) => node.key)).toEqual(["a", "e"]);
});
