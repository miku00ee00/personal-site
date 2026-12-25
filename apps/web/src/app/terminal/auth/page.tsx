import { hasAdminSession } from "#lib/server/auth/session.service";

import Auth from "./page.client";

export default async function Page() {
  return <Auth admin={await hasAdminSession()} />;
}
