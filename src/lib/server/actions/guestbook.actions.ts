"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";

import { ROUTES } from "#lib/shared/routes/routes.const";

import { withAuth } from "../auth/session.service";
import { removeGuestbookEntry } from "../desk/guestbook.service";

export const deleteGuestbookEntry = withAuth(async (id: string) => {
  await removeGuestbookEntry(z.uuid().parse(id));
  revalidatePath(ROUTES.DASHBOARD.GUESTBOOK);
});
