import { isAuthed } from "#/services/auth/session.service";
import { runApp } from "#modules/app.layer";

import Boot from "./page.client";

export default async function Page() {
  return <Boot authenticated={await isAuthed.pipe(runApp)} />;
}
