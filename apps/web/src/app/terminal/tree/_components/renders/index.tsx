import type { ComponentType } from "react";

import { ROUTES } from "#modules/routes/routes.const";
import { paths } from "#modules/routes/terminal/location.helper";
import type { Entry } from "#terminal/helpers/filesystem.type";

import { isDraft } from "../rows.helper";
import type { NodeProps } from "../tree.type";
import { Likes, Visits } from "./counter.component";
import { Directory, File, Repository } from "./row.component";
import {
  Auth,
  Dashboard,
  Guestbook,
  Home,
  NewNote,
  Program,
  Shell,
  Shortcut,
} from "./shortcuts.component";

type Match<T extends Entry> = (node: Entry) => node is T;

const and =
  <T extends Entry>(match: Match<T>, test: (node: T) => boolean) =>
  (node: Entry): node is T =>
    match(node) && test(node);

const isFile = (node: Entry) => node.kind === "file";
const isDirectory = (node: Entry) => node.kind === "directory";
const isLink = (node: Entry) => node.kind === "link";
const hasKey = (key: string) => (node: Entry) => node.key === key;
const linksTo = (href: string) => and(isLink, (node) => node.siteHref === href);

const render =
  <T extends Entry>(match: Match<T>, Component: ComponentType<NodeProps<T>>) =>
  (props: NodeProps) => {
    const { node } = props;
    return match(node) ? <Component {...props} node={node} /> : null;
  };

// The first matching rule owns the entire row content.
export const renders = [
  render(and(isFile, hasKey(paths.repository)), Repository),
  render(and(isFile, hasKey(paths.likes)), Likes),
  render(and(isFile, hasKey(paths.views)), Visits),
  render(and(isFile, isDraft), NewNote),
  render(and(isDirectory, hasKey("guestbook")), Guestbook),
  render(linksTo(ROUTES.HOME), Home),
  render(linksTo(ROUTES.TERMINAL), Shell),
  render((node) => node.kind === "program", Program),
  render(linksTo(ROUTES.AUTH), Auth),
  render(linksTo(ROUTES.DASHBOARD_ROOT), Dashboard),
  render(isDirectory, Directory),
  render(isFile, File),
  render(isLink, Shortcut),
];
