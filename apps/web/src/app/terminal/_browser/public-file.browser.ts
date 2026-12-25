import type { PublicFile } from "#terminal/helpers/files.helper";

export const readPublicFile = async (
  href: PublicFile["href"],
  signal: AbortSignal,
) => {
  const response = await fetch(href, { signal, redirect: "error" });
  if (!response.ok) throw new Error("File unavailable");
  return response.text();
};
