import * as z from "zod";

export const GUESTBOOK = "desk.guestbook";

export const githubUsernameSchema = z
  .string()
  .regex(
    /^[a-z\d](?:[a-z\d]|-(?=[a-z\d])){0,38}$/i,
    "Please enter a valid GitHub username.",
  );

export const guestbookSchema = z.strictObject({
  name: z.string().trim().max(40),
  email: z.union([
    z.literal(""),
    z.email("Please enter a valid email.").max(160),
  ]),
  githubUsername: z
    .string()
    .trim()
    .pipe(z.union([z.literal(""), githubUsernameSchema]))
    .default(""),
  message: z
    .string()
    .trim()
    .min(3, "Please write at least 3 characters.")
    .max(500),
  id: z.string().min(1),
  date: z.string().datetime(),
});
export type GuestbookEntry = Readonly<z.infer<typeof guestbookSchema>>;

export const guestbookSubmissionSchema = guestbookSchema.omit({
  id: true,
  date: true,
});
