import * as z from "zod";

const fitsKey = (key: string) => new TextEncoder().encode(key).length <= 1024;

export const filePathSchema = z
  .string()
  .min(1)
  .max(1024)
  .refine(
    (path) =>
      !/[\\\p{Cc}]/u.test(path) &&
      path.split("/").every((part) => part && part !== "." && part !== "..") &&
      fitsKey(path),
    "Invalid file path.",
  );
export const folderMarkerSchema = filePathSchema
  .transform((path) => `${path}/`)
  .refine(fitsKey, "Invalid folder path.");
export const folderSchema = z.union([z.literal(""), filePathSchema]);

export const objectUploadSchema = z.strictObject({
  path: filePathSchema,
  size: z.int().nonnegative(),
  type: z.string().regex(/^[\x20-\x7e]+$/),
  metadata: z
    .record(
      z.string().regex(/^[a-z0-9-]+$/),
      z.string().regex(/^[\x20-\x7e]*$/),
    )
    .optional(),
});
export type ObjectUpload = z.infer<typeof objectUploadSchema>;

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
