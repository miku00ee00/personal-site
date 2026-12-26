import { z } from "zod";

import {
  contentSaveSchema,
  type ContentInput,
  type ContentSummary,
} from "./content.schema";
import { documentTitle } from "./document.helper";

export const postSaveSchema = contentSaveSchema.transform((post, context) => {
  const title = documentTitle(post.content);
  if (!title) {
    context.addIssue({
      code: "custom",
      path: ["content"],
      message: "Add a heading to your document for its title.",
    });
    return z.NEVER;
  }
  return { ...post, title };
});

export type PostInput = ContentInput;
export type PostSave = z.output<typeof postSaveSchema>;
export type PostSummary = ContentSummary & Pick<PostSave, "title">;
