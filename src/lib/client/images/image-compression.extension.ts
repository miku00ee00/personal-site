import type { UploadExtension } from "#lib/client/files/upload.type";

export const imageCompression: UploadExtension = {
  label: "Compressing",
  async process(file, context) {
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type))
      return file;
    const { default: compress } = await import("browser-image-compression");
    context.signal.throwIfAborted();
    const image = await compress(file, {
      ...context,
      maxSizeMB: 2,
      maxWidthOrHeight: 1920,
      useWebWorker: true,
      fileType: "image/webp",
      initialQuality: 0.85,
    });
    return new File([image], `${file.name.replace(/\.[^.]+$/, "")}.webp`, {
      type: "image/webp",
    });
  },
};
