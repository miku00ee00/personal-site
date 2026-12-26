import type { RefCallback } from "react";

import type {
  DirectoryEntry,
  Entry,
  FileEntry,
  LinkEntry,
  Statistics,
} from "#terminal/helpers/filesystem.type";

type TreeContext = Readonly<{
  authenticated: boolean;
  stats: Statistics;
}>;

export type TreeProps = TreeContext & Readonly<{ files: readonly Entry[] }>;

export type TreeControls = Readonly<{
  initialKey: string;
  toggle: (key: string) => void;
  shell: () => void;
  play: () => void;
  help: () => void;
  back?: () => void;
}>;

export type DirectoryTreeProps = TreeProps &
  Readonly<{
    expanded: readonly string[];
    controls: TreeControls;
  }>;

export type NodeProps<T extends Entry = Entry> = TreeContext &
  Readonly<{
    node: T;
    ref: RefCallback<HTMLElement>;
    expanded: boolean;
    toggle: TreeControls["toggle"];
    play: TreeControls["play"];
  }>;

export type FileProps = NodeProps<FileEntry>;
export type DirectoryProps = NodeProps<DirectoryEntry>;
export type ShortcutProps = NodeProps<LinkEntry>;
