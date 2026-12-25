import "server-only";
import { NoSuchKey } from "@aws-sdk/client-s3";

import {
  audioIdSchema,
  manifestSchema,
  type AudioTrack,
} from "#lib/shared/audio/audio.schema";

import {
  getObject,
  getPublicUrl,
  headObject,
  putObject,
} from "../s3/s3.service";

export const putManifest = async (id: string, value: unknown) => {
  const body = JSON.stringify(manifestSchema.parse(value));
  await putObject(
    `audio/${audioIdSchema.parse(id)}/metadata.json`,
    new TextEncoder().encode(body),
    { contentType: "application/json", createOnly: true },
  );
};

export const readManifest = async (id: string) => {
  const key = `audio/${audioIdSchema.parse(id)}/metadata.json`;
  const object = await getObject(key).catch((error: unknown) => {
    if (error instanceof NoSuchKey) return null;
    throw error;
  });
  if (!object) return null;
  if (!object.Body || !object.ContentLength || object.ContentLength > 8192) {
    if (object.Body && "destroy" in object.Body) object.Body.destroy();
    return false;
  }
  const text = await object.Body.transformToString();
  try {
    return manifestSchema.parse(JSON.parse(text));
  } catch {
    return false;
  }
};
export const readAsset = async (id: string): Promise<AudioTrack | null> => {
  const manifest = await readManifest(id);
  if (!manifest) return null;
  const prefix = `audio/${id}/`;
  const track = prefix + manifest.file;
  const spectrum = `${prefix}spectrum.bin`;
  const description = `${prefix}description.vtt`;
  const [media, data, captions] = await Promise.all([
    headObject(track),
    headObject(spectrum),
    headObject(description),
  ]);
  if (!media?.ContentLength || !data?.ContentLength) return null;
  const { title, artist, duration } = manifest;
  return {
    id,
    title,
    artist,
    duration,
    src: getPublicUrl(track),
    spectrumSrc: getPublicUrl(spectrum),
    descriptionSrc: captions?.ContentLength ? getPublicUrl(description) : null,
  };
};
