import * as z from "zod";

export const guestbookDraftSchema = z.object({
  name: z.string().max(40),
  email: z.string().max(160),
  githubUsername: z.string().max(39).optional(),
  message: z.string().max(500),
});
export type GuestbookDraft = Readonly<z.infer<typeof guestbookDraftSchema>>;

export const emptyGuestbookDraft: GuestbookDraft = {
  name: "",
  email: "",
  githubUsername: "",
  message: "",
};
