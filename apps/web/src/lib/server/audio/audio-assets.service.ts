import "server-only";
import { and, inArray, like, sql } from "drizzle-orm";
import { cacheLife, cacheTag } from "next/cache";

import type { AudioTrack } from "#lib/shared/audio/audio.schema";

import { requireAdmin } from "../auth/session.service";
import { db } from "../db/db.instance";
import { configs } from "../db/db.table";
import {
  readPublicDeskConfiguration,
  deskConfigurationTag,
} from "../desk/desk-configuration.service";
import { getPublicUrl } from "../s3/s3.service";
import {
  audioAssetKey,
  audioRecordSchema,
  parseAudioRecord,
  type AudioRecord,
} from "./audio-record.schema";

const audioUrl = (path: string) => getPublicUrl(`audio/${path}`);

const readAssets = async (ids?: readonly string[]): Promise<AudioTrack[]> => {
  if (ids?.length === 0) return [];
  const rows = await db
    .select()
    .from(configs)
    .where(
      and(
        ids
          ? inArray(configs.key, ids.map(audioAssetKey))
          : like(configs.key, "audio.asset.%"),
        sql`${configs.value}->>'status' = 'ready'`,
      ),
    )
    .orderBy(sql`${configs.value}->>'created_at' desc`);

  return rows.map(parseAudioRecord).map((record) => ({
    id: record.id,
    title: record.title,
    artist: record.artist,
    src: audioUrl(record.playback_path),
    duration: record.duration,
    descriptionSrc: record.description_path
      ? audioUrl(record.description_path)
      : null,
    spectrumSrc: record.spectrum_path ? audioUrl(record.spectrum_path) : null,
  }));
};

export const listAudioAssets = async () => {
  await requireAdmin();
  return readAssets();
};

export const readPublicPlaylist = async (): Promise<readonly AudioTrack[]> => {
  "use cache";
  cacheLife("hours");
  cacheTag(deskConfigurationTag);
  const desk = await readPublicDeskConfiguration();
  const tracks =
    desk.items.find((item) => item.type === "record")?.config.tracks ?? [];
  const assets = await readAssets(tracks.map((track) => track.assetId));
  const byId = new Map(assets.map((asset) => [asset.id, asset]));
  return tracks.flatMap(({ assetId, title, artist }) => {
    const media = byId.get(assetId);
    return media ? [{ ...media, title, artist }] : [];
  });
};

export const areAudioReferencesReady = async (ids: readonly string[]) =>
  (await readAssets(ids)).length === new Set(ids).size;

export const createAudioRecord = async (id: string, record: AudioRecord) => {
  await db.insert(configs).values({
    key: audioAssetKey(id),
    value: audioRecordSchema.parse(record),
  });
};
