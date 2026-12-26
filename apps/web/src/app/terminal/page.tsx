import { isValidSession } from "#/services/auth/session.service";

import Boot from "./page.client";

export default async function Page() {
  return <Boot authenticated={await isValidSession()} />;
}
