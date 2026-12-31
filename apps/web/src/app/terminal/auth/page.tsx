import { isAuthed } from "#/services/auth/session.service";
import { runApp } from "#modules/app.layer";

import Auth from "./page.client";

export default async function Page() {
  return <Auth authenticated={await isAuthed.pipe(runApp)} />;
}
