import { isDeepStrictEqual } from "node:util";

import { eq, like, or, sql } from "drizzle-orm";
import { z } from "zod";

import {
  putManifest,
  readAsset,
  readManifest,
} from "#lib/server/audio/manifest.service";
import { db } from "#lib/server/db/db.instance";
import { configs } from "#lib/server/db/db.table";
import { headObject } from "#lib/server/s3/s3.service";
import { audioIdSchema, manifestSchema } from "#lib/shared/audio/audio.schema";
import { SITE, siteSchema } from "#lib/shared/config";

const oldDesk = "desk.configuration";
const prefix = "audio.asset.";
const legacyDesk = z.object({
  items: z.array(
    z.object({
      type: z.enum([
        "display",
        "intro",
        "lamp",
        "record",
        "books",
        "letter",
        "coffee",
        "pencil",
      ]),
      config: z.record(z.string(), z.unknown()),
    }),
  ),
});
const migrateSite = (value: unknown) => {
  if (value === undefined) return siteSchema.parse({});
  const { items } = legacyDesk.parse(value);
  const intros = items.filter((item) => item.type === "intro");
  if (intros.length > 1) throw new Error("Duplicate intro");
  return siteSchema.parse(intros[0]?.config ?? {});
};
const recording = z.object({
  status: z.literal("ready"),
  title: z.string(),
  artist: z.string(),
  duration: z.number(),
  playback_path: z.string(),
  spectrum_path: z.string(),
  description_path: z.string().optional(),
});
const inspect = async (id: string, value: unknown) => {
  const {
    title,
    artist,
    duration,
    playback_path,
    spectrum_path,
    description_path,
  } = recording.parse(value);
  const file = playback_path.split("/")[1];
  const manifest = manifestSchema.parse({ title, artist, duration, file });
  if (
    playback_path !== `${id}/${file}` ||
    spectrum_path !== `${id}/spectrum.bin` ||
    (description_path !== undefined &&
      description_path !== `${id}/description.vtt`)
  )
    throw new Error(`Unexpected paths for ${id}`);
  for (const path of [playback_path, spectrum_path, description_path]) {
    if (path && !(await headObject(`audio/${path}`))?.ContentLength)
      throw new Error(`Missing or empty audio/${path}`);
  }
  const current = await readManifest(id);
  if (current !== null && !isDeepStrictEqual(current, manifest))
    throw new Error(`Conflicting manifest: ${id}`);
  return { id, manifest, missing: current === null };
};
const load = async (client: Pick<typeof db, "select">) =>
  client
    .select()
    .from(configs)
    .where(
      or(
        eq(configs.key, oldDesk),
        like(configs.key, `${prefix}%`),
        eq(configs.key, SITE),
      ),
    )
    .orderBy(configs.key);

const migrate = async () => {
  const [apply] = z
    .tuple([z.literal("--apply").optional()])
    .parse(process.argv.slice(2));
  const rows = await load(db);
  const values = new Map(rows.map((row) => [row.key, row.value]));
  const site = migrateSite(values.get(oldDesk));
  const pending = !values.has(SITE);
  if (!pending && !isDeepStrictEqual(values.get(SITE), site))
    throw new Error("Conflicting configuration: site");
  const assets = [];
  for (const { key, value } of rows) {
    if (!key.startsWith(prefix)) continue;
    console.log("Checking", key);
    assets.push(
      await inspect(audioIdSchema.parse(key.slice(prefix.length)), value),
    );
  }
  console.log(
    "Missing manifests",
    assets.filter((asset) => asset.missing).map((asset) => asset.id),
    "Create site",
    pending,
  );
  if (!apply) return;
  for (const { id, manifest, missing } of assets) {
    if (missing) await putManifest(id, manifest);
    if (
      !isDeepStrictEqual(await readManifest(id), manifest) ||
      !(await readAsset(id))
    )
      throw new Error(`Verification failed: ${id}`);
  }
  await db.transaction(async (tx) => {
    await tx.execute(sql`lock table site.configs in share row exclusive mode`);
    if (!isDeepStrictEqual(rows, await load(tx)))
      throw new Error("Configuration changed during migration");
    if (pending) await tx.insert(configs).values({ key: SITE, value: site });
  });
  console.log("Verified and committed.");
};
try {
  await migrate();
} finally {
  await db.$client.end();
}
