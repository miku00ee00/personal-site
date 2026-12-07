export const searchableFileName = (name: string) =>
  name.normalize("NFKC").replace(/[^a-zA-Z0-9._-]/g, "_");
export const makeFilePath = (id: string, name: string) =>
  `${id}-${searchableFileName(name).slice(-180) || "file"}`;

export function formatSize(bytes: number) {
  if (bytes < 1024) return `${Math.round(bytes)} B`;
  return bytes >= 1024 * 1024
    ? `${(bytes / 1024 / 1024).toFixed(1)} MiB`
    : `${(bytes / 1024).toFixed(1)} KiB`;
}
