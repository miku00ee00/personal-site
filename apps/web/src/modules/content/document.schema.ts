import {
  BlockNoteEditor,
  blockToNode,
  defaultBlockSpecs,
  type PartialBlock,
  type PropSchema,
} from "@blocknote/core";
import { mapValues } from "es-toolkit";
import * as z from "zod";

import { mediaRowConfig, type CmsBlock } from "./blocknote.schema";
import { columnLayoutSchema } from "./column-layout.schema";
import { linkMetadataSchema, webUrlSchema } from "./link-metadata.schema";

const safeUrl = z.union([
  z.literal(""),
  z.string().startsWith("#"),
  z.url({ protocol: /^(https?|mailto)$/ }),
]);
const tableSpan = z.int().min(1).max(5000);
const headerCount = z.int().min(0).max(5000);

// Check before conversion. BlockNote drops empty links and allocates arrays for table spans.
const safeContent = (value: unknown): boolean => {
  if (!value || typeof value !== "object") return true;
  if ("type" in value && value.type === "link" && !("href" in value))
    return false;
  return Object.entries(value).every(([key, item]) => {
    if (key === "href") return safeUrl.safeParse(item).success;
    if (key === "colspan" || key === "rowspan")
      return tableSpan.safeParse(item).success;
    if (key === "headerCols" || key === "headerRows")
      return headerCount.safeParse(item).success;
    return safeContent(item);
  });
};

const propertySchema = (spec: PropSchema[string], name: string) => {
  if (name === "url") return safeUrl;
  if (name === "previewWidth") return z.number().nonnegative();
  if (name === "start") return z.int();
  if (spec.values) return z.literal(spec.values);
  const type = "type" in spec ? spec.type : typeof spec.default;
  if (type === "boolean") return z.boolean();
  if (type === "number") return z.number();
  return z.string();
};

const inline = z
  .custom<PartialBlock["content"]>(
    (value) =>
      typeof value === "string" || (Array.isArray(value) && safeContent(value)),
    "Invalid text or link.",
  )
  .optional();
const contentByKind = {
  none: z.never().optional(),
  inline,
  plain: inline,
  table: z.custom<PartialBlock["content"]>(
    (value) =>
      value !== null &&
      typeof value === "object" &&
      "rows" in value &&
      Array.isArray(value.rows) &&
      safeContent(value),
    "Invalid table or link.",
  ),
};
const id = z.string().min(1).optional();
const children = z.array(z.lazy(() => blockSchema));
let pmSchema: BlockNoteEditor["pmSchema"] | undefined;
const nativeBlocks = Object.values(defaultBlockSpecs).map(({ config }) => {
  const props: PropSchema = config.propSchema;
  return z
    .object({
      id,
      type: z.literal(config.type),
      props: z.object(mapValues(props, propertySchema)).partial().optional(),
      content: contentByKind[config.content],
      children: children.optional(),
    })
    .refine((block): block is typeof block & CmsBlock => {
      // Children may include site blocks and are validated separately.
      pmSchema ??= BlockNoteEditor.create().pmSchema;
      try {
        blockToNode({ ...block, children: undefined }, pmSchema).check();
        return true;
      } catch {
        return false;
      }
    }, "Invalid BlockNote block.");
});

const column = z.object({
  id,
  type: z.literal("column"),
  props: z.object({ width: z.number().positive().optional() }).optional(),
  children: children
    .min(1)
    .refine(
      (children) => children.every((child) => child.type !== "columnList"),
      "Columns require ordinary blocks.",
    ),
});

const blockSchema: z.ZodType<CmsBlock> = z.discriminatedUnion("type", [
  z.object({
    id,
    type: z.literal("columnList"),
    props: columnLayoutSchema.optional(),
    children: z.array(column).min(2).max(100),
  }),
  z.object({
    id,
    type: z.literal("linkCard"),
    props: linkMetadataSchema
      .partial()
      .extend({ url: z.union([z.literal(""), webUrlSchema]) }),
    children: z.array(z.never()).optional(),
  }),
  z.object({
    id,
    type: z.literal("mediaRow"),
    props: z
      .object({
        columns: z.literal(mediaRowConfig.propSchema.columns.values).optional(),
      })
      .optional(),
    children: children
      .max(100)
      .refine(
        (children) =>
          children.every(
            (child) =>
              ["image", "video", "audio", "file", "linkCard"].includes(
                child.type ?? "",
              ) && !child.children?.length,
          ),
        "Media rows only accept media and link cards.",
      ),
  }),
  ...nativeBlocks,
]);

export const documentSchema = z.array(blockSchema).max(5000);
export type BlockDocument = z.infer<typeof documentSchema>;
