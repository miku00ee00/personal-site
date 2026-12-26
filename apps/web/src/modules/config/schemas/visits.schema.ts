import * as z from "zod";

export const VISITS = "desk.visits";
export const visitsSchema = z.int().nonnegative().default(0);
export type VisitsConfig = z.infer<typeof visitsSchema>;
