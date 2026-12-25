import * as z from "zod";

import {
  guestbookSchema,
  type GuestbookConfig,
} from "../config/schemas/guestbook.schema";
export { githubUsernameSchema } from "../config/schemas/guestbook.schema";
export type GuestbookEntry = Readonly<GuestbookConfig>;

export const guestbookDraftSchema = z.object({
  name: z.string().max(40),
  email: z.string().max(160),
  githubUsername: z.string().max(39).optional(),
  message: z.string().max(500),
});
export const guestbookSubmissionSchema = guestbookSchema.omit({
  id: true,
  date: true,
});
export type GuestbookDraft = Readonly<z.infer<typeof guestbookDraftSchema>>;

export const emptyGuestbookDraft: GuestbookDraft = {
  name: "",
  email: "",
  githubUsername: "",
  message: "",
};
