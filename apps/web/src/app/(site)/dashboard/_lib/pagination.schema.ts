import { z } from "zod";

export type PaginatedPageProps = Readonly<{
  searchParams: Promise<{ page?: string | string[] }>;
}>;

export const pageIndexSchema = z.coerce
  .number()
  .int()
  .min(0)
  .max(100000)
  .catch(0);
