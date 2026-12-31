import type { ServerEnv } from "#modules/app.layer";

import type { Dataset } from "./content";

type Target = Pick<
  ServerEnv,
  | "VERCEL"
  | "DATABASE_URL"
  | "S3_ENDPOINT"
  | "S3_BUCKET"
  | "S3_ACCESS_KEY_ID"
  | "S3_PUBLIC_URL"
>;

// Only local Compose can supplement a populated site or load development media.
export const seedTarget = (
  mode: Dataset,
  id: string | undefined,
  target: Target,
) => {
  if (id === undefined && mode === "init") return "empty";
  const expected = `site_${id}`;
  const bucket = `site-${id}`;
  const db = new URL(target.DATABASE_URL);
  if (
    !id ||
    !/^[0-9a-f]{12}$/.test(id) ||
    target.VERCEL ||
    db.protocol !== "postgresql:" ||
    db.host !== "db.postgres.localhost.internal:5432" ||
    db.username !== expected ||
    db.pathname !== `/${expected}` ||
    db.search ||
    db.hash ||
    target.S3_ENDPOINT !== "http://caddy:8333" ||
    target.S3_BUCKET !== bucket ||
    target.S3_ACCESS_KEY_ID !== bucket ||
    target.S3_PUBLIC_URL !== `https://objects.s3.localhost/${bucket}`
  ) {
    throw new Error("Expected this worktree's local database and bucket.");
  }
  return "local";
};
