import { ROUTES } from "#lib/shared/routes/routes.const";

const folders = ["posts", "thoughts", "guestbook"];
export const publicFiles = [
  ROUTES.RSS,
  ROUTES.SITEMAP,
  ROUTES.LLMS,
  ROUTES.ROBOTS,
  ROUTES.FAVICON,
] as const;
export const paths = {
  readme: "README.md",
  likes: "likes.log",
  views: "views.log",
  help: "help.txt",
  auth: "auth",
  newNote: "guestbook/new.md",
  env: ".env",
  preferences: ".nestrc",
} as const;
const files: readonly string[] = [
  ...Object.values(paths).filter((key) => key !== paths.auth),
  ...publicFiles.map((href) => href.slice(1)),
];
export const isTerminalFile = (path: string) =>
  files.includes(path) ||
  /^(posts|thoughts|guestbook)\/[\w-]{1,128}$/u.test(path);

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
  const folder = path.replace(/\/$/u, "");
  if (path === "tree" || folders.includes(folder) || !path) {
    const open = (params.get("open") ?? "").split(",");
    const expanded = folders.filter(
      (key) => folder === key || open.includes(key),
    );
    return {
      ...base,
      program: path || expanded.length ? "tree" : "",
      expanded,
    };
  }
  if (path === "auth") return { ...base, program: path };
  if (path === "bash" || path === "shell") {
    const cwd = params.get("cwd") ?? "";
    return { ...base, program: "bash", cwd: folders.includes(cwd) ? cwd : "" };
  }
  const [program, ...segments] = path.split("/");
  if (program === "less" || program === "vim") {
    const file = segments.length
      ? segments.join("/")
      : (params.get("file") ?? "");
    if (isTerminalFile(file) || (!file && program === "vim"))
      return { ...base, program, file };
  }
  // Older bookmarks addressed the file or folder directly.
  if (isTerminalFile(path))
    return {
      ...base,
      program: path === paths.newNote ? "vim" : "less",
      file: path,
    };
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
    (program === "less" || program === "vim") && isTerminalFile(file);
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
