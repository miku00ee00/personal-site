import { ROUTES } from "../routes.const";

export type DocumentResource = Readonly<{
  type: "post" | "thought" | "guestbook";
  id: string;
}>;

const documentTypes = new Map<string, DocumentResource["type"]>([
  ["posts", "post"],
  ["thoughts", "thought"],
  ["guestbook", "guestbook"],
]);
const folders = [...documentTypes.keys()];

export const publicFiles = [
  ROUTES.RSS,
  ROUTES.SITEMAP,
  ROUTES.LLMS,
  ROUTES.ROBOTS,
  ROUTES.FAVICON,
] as const;
export const paths = {
  readme: "README.md",
  repository: "repository.url",
  likes: "likes.log",
  views: "views.log",
  help: "help.txt",
  auth: "auth",
  newNote: "guestbook/new.md",
  env: ".env",
  preferences: ".nestrc",
} as const;

export type LocalPath = typeof paths.preferences | typeof paths.newNote;
export type VirtualPath = Exclude<
  (typeof paths)[keyof typeof paths],
  LocalPath | typeof paths.auth
>;
export type Resource =
  | DocumentResource
  | { type: "public"; href: (typeof publicFiles)[number] }
  | { type: "local"; path: LocalPath }
  | { type: "virtual"; path: VirtualPath };

export const resolveFile = (path: string): Resource | undefined => {
  switch (path) {
    case paths.preferences:
    case paths.newNote:
      return { type: "local", path };
    case paths.readme:
    case paths.repository:
    case paths.env:
    case paths.help:
    case paths.likes:
    case paths.views:
      return { type: "virtual", path };
  }
  const slash = path.indexOf("/");
  if (slash < 0) {
    const href = publicFiles.find((url) => url === `/${path}`);
    return href && { type: "public", href };
  }
  const type = documentTypes.get(path.slice(0, slash));
  const id = path.slice(slash + 1);
  if (type && /^[\w-]{1,128}$/u.test(id)) return { type, id };
};

export type TerminalLocation = Readonly<{
  program: "" | "tree" | "bash" | "less" | "vim" | "auth";
  file: string;
  cwd: string;
  expanded: readonly string[];
  zoom: boolean;
}>;

export const rootLocation: TerminalLocation = {
  program: "",
  file: "",
  cwd: "",
  expanded: [],
  zoom: false,
};

type Query = Pick<URLSearchParams, "get">;
export const parseTerminalPath = (
  path: string,
  params: Query,
): TerminalLocation => {
  const base = { ...rootLocation, zoom: params.get("zoom") === "1" };
  if (!path) return base;
  if (path === "tree") {
    const open = (params.get("open") ?? "").split(",");
    return {
      ...base,
      program: path,
      expanded: folders.filter((key) => open.includes(key)),
    };
  }
  if (path === "auth") return { ...base, program: path };
  if (path === "bash") {
    const cwd = params.get("cwd") ?? "";
    return { ...base, program: path, cwd: folders.includes(cwd) ? cwd : "" };
  }
  if (path === "vim") return { ...base, program: path };
  const [program, ...segments] = path.split("/");
  if (program === "less" || program === "vim") {
    const file = segments.join("/");
    if (resolveFile(file)) return { ...base, program, file };
  }
  return rootLocation;
};

export const parseTerminalHash = (hash: string): TerminalLocation => {
  if (!hash.startsWith("#/")) return rootLocation;
  const [path, query] = hash.slice(2).split("?");
  return parseTerminalPath(path, new URLSearchParams(query));
};

const programPath = (
  { program, file, cwd, expanded, zoom }: TerminalLocation,
  embedded = false,
) => {
  const hasFile =
    (program === "less" || program === "vim") && resolveFile(file);
  if (program === "less" && !hasFile) return "";
  const open = folders.filter((key) => expanded.includes(key));
  const flags = [
    program === "tree" && open.length && `open=${open.join(",")}`,
    program === "bash" && folders.includes(cwd) && `cwd=${cwd}`,
    zoom && "zoom=1",
    embedded && "embed=1",
  ].filter(Boolean);
  const path = program ? `/${program}${hasFile ? `/${file}` : ""}` : "";
  return path + (flags.length ? `?${flags.join("&")}` : "");
};

export const terminalHash = (location: TerminalLocation) => {
  const path = programPath(location);
  return path ? `#${path.startsWith("/") ? "" : "/"}${path}` : "";
};

export const terminalPath = (location: TerminalLocation, embedded = false) =>
  ROUTES.TERMINAL + programPath({ ...location, zoom: false }, embedded);
