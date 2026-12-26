export type TreeNode<T> = Readonly<{
  key: string;
  children?: readonly T[];
}>;

export type TreeRow<T> = Readonly<{
  node: T;
  parentKey: string | null;
  depth: number;
  last: boolean;
  expanded: boolean;
}>;

export const visibleRows = <T extends TreeNode<T>>(
  nodes: readonly T[],
  expanded: ReadonlySet<string>,
): readonly TreeRow<T>[] => {
  const rows: TreeRow<T>[] = [];
  const visit = (
    siblings: readonly T[],
    parentKey: string | null,
    depth: number,
  ) => {
    siblings.forEach((node, index) => {
      const open = node.children !== undefined && expanded.has(node.key);
      rows.push({
        node,
        parentKey,
        depth,
        last: index === siblings.length - 1,
        expanded: open,
      });
      if (open) visit(node.children, node.key, depth + 1);
    });
  };
  visit(nodes, null, 0);
  return rows;
};
