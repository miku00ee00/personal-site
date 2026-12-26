import { z } from "zod";

import { requireAuth } from "#/services/auth/session.service";
import { GUESTBOOK } from "#modules/config";
import { queryConfig } from "#modules/config/config.service";

import Guestbook from "./page.client";

type Props = Readonly<{
  searchParams: Promise<{ page?: string | string[] }>;
}>;

const pageIndexSchema = z.coerce.number().int().min(0).max(100000).catch(0);

export default async function Page({ searchParams }: Props) {
  await requireAuth("redirect");
  const page = pageIndexSchema.parse((await searchParams).page);
  const entries = await queryConfig(GUESTBOOK);
  const sorted = entries.toSorted(
    (a, b) =>
      Date.parse(b.date) - Date.parse(a.date) || b.id.localeCompare(a.id),
  );
  return (
    <Guestbook
      entries={sorted.slice(page * 50, (page + 1) * 50)}
      total={entries.length}
      page={page}
    />
  );
}
