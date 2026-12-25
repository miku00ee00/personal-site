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
const isFile = (path: string) =>
  files.includes(path) ||
  /^(posts|thoughts|guestbook)\/[\w-]{1,128}$/u.test(path);

export type TerminalLocation = Readonly<{
  program: "" | "tree" | "shell" | "less" | "vim" | "auth";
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
const parse = (path: string, params: Query): TerminalLocation => {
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
  if (path === "shell") {
    const cwd = params.get("cwd") ?? "";
    return { ...base, program: path, cwd: folders.includes(cwd) ? cwd : "" };
  }
  if (path === "less" || path === "vim") {
    const file = params.get("file") ?? "";
    if (isFile(file) || (!file && path === "vim"))
      return { ...base, program: path, file };
  }
  // Older bookmarks addressed the file or folder directly.
  if (isFile(path))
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
  return parse(path, new URLSearchParams(query));
};

export const terminalHash = ({
  program,
  file,
  cwd,
  expanded,
  zoom,
}: TerminalLocation) => {
  const hasFile = (program === "less" || program === "vim") && isFile(file);
  if (program === "less" && !hasFile) return "";
  const open = folders.filter((key) => expanded.includes(key));
  const flags = [
    program === "tree" && open.length && `open=${open.join(",")}`,
    hasFile && `file=${file}`,
    program === "shell" && folders.includes(cwd) && `cwd=${cwd}`,
    zoom && "zoom=1",
  ].filter(Boolean);
  if (!program && !flags.length) return "";
  return `#/${program}${flags.length ? `?${flags.join("&")}` : ""}`;
};

export const terminalPath = (location: TerminalLocation) =>
  ROUTES.TERMINAL + terminalHash({ ...location, zoom: false }).slice(1);

export const pathHash = (path: string, params: Query) =>
  terminalHash({ ...parse(path, params), zoom: false });
