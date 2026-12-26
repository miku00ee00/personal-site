import * as z from "zod";

export const PASSKEY = "auth.passkey";
export const passkeySchema = z.object({
  id: z.base64url(),
  rp_id: z.string(),
  user_handle: z.base64url(),
  public_key: z.base64url(),
  counter: z.int().nonnegative(),
});

export type PasskeyConfig = z.infer<typeof passkeySchema>;
