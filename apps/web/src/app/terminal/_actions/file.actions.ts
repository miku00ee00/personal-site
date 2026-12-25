"use server";

import { z } from "zod";

import { queryConfigs } from "#lib/server/config/config.service";
import { LIKES, VISITS } from "#lib/shared/config";
import {
  queryTerminalDocument,
  terminalText,
} from "#terminal/services/document.service";

export const queryCounters = async () => {
  const values = await queryConfigs(LIKES, VISITS);
  return { likes: values[LIKES], visits: values[VISITS] };
};

export const cat = async (path: string) => {
  const document = await queryTerminalDocument(z.string().parse(path));
  return document ? terminalText(document) : "File no longer available.";
};
