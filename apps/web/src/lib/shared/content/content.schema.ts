import * as z from "zod";

import { countCharacters, documentText } from "./document.helper";
import { documentSchema } from "./document.schema";

export const statusSchema = z.enum(["show", "hide"]);
export type Status = z.output<typeof statusSchema>;

export const contentKindSchema = z.enum(["posts", "thoughts"]);
export type ContentKind = z.infer<typeof contentKindSchema>;

export const contentSaveSchema = z
  .object({
    id: z.uuid().optional(),
    content: documentSchema,
    status: statusSchema,
    published_at: z.iso.datetime({ offset: true }),
  })
  .transform((input) => {
    const text = documentText(input.content);
    return {
      ...input,
      character_count: countCharacters(text),
      excerpt: Array.from(text).slice(0, 200).join(""),
    };
  });

// The editor needs validated blocks before the save transform adds summaries.
export type ContentInput = z.output<typeof contentSaveSchema.in>;
export type ContentSave = z.output<typeof contentSaveSchema>;
export type ContentSummary = Pick<
  Required<ContentInput>,
  "id" | "status" | "published_at"
>;
