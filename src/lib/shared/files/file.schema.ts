import * as z from "zod";

export const MAX_DOWNLOAD_BYTES = 50 * 1024 * 1024;

export const filePathSchema = z
  .string()
  .min(1)
  .max(1024)
  .refine(
    (path) =>
      !/[\\\p{Cc}]/u.test(path) &&
      path.split("/").every((part) => part && part !== "." && part !== "..") &&
      new TextEncoder().encode(path).length <= 1024,
    "Invalid file path.",
  );
export const folderSchema = z.union([z.literal(""), filePathSchema]);

export type StoredFile = Readonly<{
  path: string;
  name: string;
  url: string;
  size: number;
  lastModified: string;
}>;
export type FileListing = Readonly<{
  folder: string;
  folders: readonly string[];
  items: readonly StoredFile[];
  next?: string;
}>;
