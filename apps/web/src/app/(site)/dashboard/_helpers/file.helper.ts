export const folderPrefix = (folder: string) => (folder ? `${folder}/` : "");

export const makeFilePath = (id: string, name: string, folder = "") => {
  const filename = name.normalize("NFC").replace(/[/\\\p{Cc}]/gu, "_");
  return `${folderPrefix(folder)}${id}-${filename || "file"}`;
};

export const displayFileName = (path: string) =>
  path.replace(/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}-/i, "");

export const fileKind = (name: string) => {
  if (/\.(avif|bmp|gif|jpe?g|png|svg|webp)$/i.test(name)) return "image";
  if (/\.(aac|flac|m4a|mp3|ogg|wav)$/i.test(name)) return "audio";
  if (/\.(m4v|mov|mp4|webm)$/i.test(name)) return "video";
  return "file";
};

export const formatSize = (bytes: number) => {
  if (bytes < 1024) return `${Math.round(bytes)} B`;
  return bytes >= 1024 * 1024
    ? `${(bytes / 1024 / 1024).toFixed(1)} MiB`
    : `${(bytes / 1024).toFixed(1)} KiB`;
};
