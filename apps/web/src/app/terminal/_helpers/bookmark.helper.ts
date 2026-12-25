import { notFound, redirect } from "next/navigation";

import {
  isTerminalFile,
  parseTerminalPath,
  terminalPath,
} from "#lib/shared/terminal/location.helper";

type Query = Record<string, string | string[] | undefined>;

export const redirectBookmark = (path: string, query: Query): never => {
  const get = (name: string) => {
    const value = query[name];
    return typeof value === "string" ? value : (value?.[0] ?? null);
  };
  const target = parseTerminalPath(path, { get });
  if (!target.program) notFound();
  redirect(terminalPath(target, get("embed") === "1"));
};

export type FilePageProps = Readonly<{
  params: Promise<{ file?: string[] }>;
  searchParams: Promise<Query>;
}>;

export const filePath = async (
  program: "less" | "vim",
  { params, searchParams }: FilePageProps,
) => {
  const path = (await params).file?.join("/") ?? "";
  if (path) {
    if (!isTerminalFile(path)) notFound();
    return path;
  }
  const query = await searchParams;
  if (query.file) redirectBookmark(program, query);
  if (program === "less") notFound();
  return "";
};
