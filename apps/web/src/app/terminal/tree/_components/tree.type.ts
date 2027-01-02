import type { RefCallback } from "react";

import type {
  DirectoryEntry,
  Entry,
  FileEntry,
  LinkEntry,
} from "#terminal/helpers/filesystem.type";

export type TreeControls = Readonly<{
  initialKey: string;
  toggle: (key: string) => void;
  shell: () => void;
  play: () => void;
  help: () => void;
  back?: () => void;
}>;

export type DirectoryTreeProps = Readonly<{
  expanded: readonly string[];
  controls: TreeControls;
}>;

export type NodeProps<T extends Entry = Entry> = Readonly<{
  node: T;
  ref: RefCallback<HTMLElement>;
  expanded: boolean;
  toggle: TreeControls["toggle"];
  play: TreeControls["play"];
}>;

export type FileProps = NodeProps<FileEntry>;
export type DirectoryProps = NodeProps<DirectoryEntry>;
export type ShortcutProps = NodeProps<LinkEntry>;
