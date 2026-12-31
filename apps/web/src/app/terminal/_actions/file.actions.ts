"use server";

import * as Effect from "effect/Effect";
import { z } from "zod";

import { readPublishedFile } from "#app/terminal/_queries";
import { runApp } from "#modules/app.layer";
import { terminalText } from "#terminal/services/document.service";

export const cat = async (path: string) =>
  Effect.gen(function* () {
    const name = yield* Effect.try(() => z.string().parse(path));
    const file = yield* readPublishedFile(name);
    if (!file) return null;
    return file.kind === "text" ? file.body : terminalText(file.blocks);
  }).pipe(runApp);
