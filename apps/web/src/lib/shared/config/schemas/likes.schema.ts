import * as z from "zod";

export const LIKES = "desk.likes";
export const likesSchema = z.int().nonnegative().default(0);
export type LikesConfig = z.infer<typeof likesSchema>;
