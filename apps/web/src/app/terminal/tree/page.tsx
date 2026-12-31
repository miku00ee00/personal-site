import * as Effect from "effect/Effect";

import { isAuthed } from "#/services/auth/session.service";
import { getDirectory } from "#app/terminal/_queries";
import { runApp } from "#modules/app.layer";

import Tree from "./page.client";

export default async function Page() {
  const [directory, authenticated] = await Effect.all(
    [Effect.promise(() => getDirectory()), isAuthed],
    { concurrency: "unbounded" },
  ).pipe(runApp);
  return <Tree {...directory} authenticated={authenticated} />;
}
