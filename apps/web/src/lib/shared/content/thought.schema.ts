import type { z } from "zod";

import {
  contentSaveSchema,
  type ContentInput,
  type ContentSummary,
} from "./content.schema";
export const thoughtSaveSchema = contentSaveSchema;
export type ThoughtInput = ContentInput;
export type ThoughtSave = z.output<typeof thoughtSaveSchema>;
export type ThoughtSummary = ContentSummary;
