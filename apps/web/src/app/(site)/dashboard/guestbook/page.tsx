import { requireAdminPage } from "#lib/server/auth/session.service";
import { listManagedGuestbook } from "#lib/server/desk/guestbook.service";

import {
  pageIndexSchema,
  type PaginatedPageProps,
} from "../_lib/pagination.schema";
import { GuestbookManager } from "./_components/guestbook-manager.component";

export default async function Page({ searchParams }: PaginatedPageProps) {
  await requireAdminPage();
  const page = pageIndexSchema.parse((await searchParams).page);
  const guestbook = await listManagedGuestbook(page);
  return <GuestbookManager {...guestbook} page={page} />;
}
