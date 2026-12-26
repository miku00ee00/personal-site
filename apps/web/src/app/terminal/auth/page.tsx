import { isValidSession } from "#/services/auth/session.service";

import Auth from "./page.client";

export default async function Page() {
  return <Auth authenticated={await isValidSession()} />;
}
