import { hasAdminSession } from "#lib/server/auth/session.service";

import Boot from "./page.client";

export default async function Page() {
  return <Boot admin={await hasAdminSession()} />;
}
