"use server";

import { z } from "zod";

import { terminalText } from "#terminal/services/document.service";
import { readPublishedFile } from "#terminal/services/file.service";

export const cat = async (path: string) => {
  const file = await readPublishedFile(z.string().parse(path));
  if (!file) return null;
  return file.kind === "text" ? file.body : terminalText(file);
};
