"use server";

import { z } from "zod";

import { queryConfigs } from "#lib/server/config/config.service";
import { LIKES, VISITS } from "#lib/shared/config";
import { terminalText } from "#terminal/services/document.service";
import { readPublishedFile } from "#terminal/services/file.service";

export const queryCounters = async () => {
  const values = await queryConfigs(LIKES, VISITS);
  return { likes: values[LIKES], visits: values[VISITS] };
};

export const cat = async (path: string) => {
  const file = await readPublishedFile(z.string().parse(path));
  return file.kind === "text" ? file.body : terminalText(file);
};
