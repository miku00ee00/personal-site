import { headObject, putObject } from "#lib/server/s3/s3.service";
import { sourceContentType } from "#lib/shared/audio/audio.schema";
import { playlist } from "#lib/shared/audio/playlist.const";

const uploadMissing = async (key: string, contentType: string) => {
  if (await headObject(key)) return;
  const source = new URL(`../apps/web/storage/${key}`, import.meta.url);
  await putObject(key, await Bun.file(source).bytes(), {
    contentType,
    createOnly: true,
  });
  console.log(`Uploaded ${key}`);
};

for (const { id, file } of playlist) {
  await uploadMissing(`audio/${id}/${file}`, sourceContentType(file));
  await uploadMissing(`audio/${id}/spectrum.bin`, "application/octet-stream");
  await uploadMissing(`audio/${id}/description.vtt`, "text/vtt");
}
