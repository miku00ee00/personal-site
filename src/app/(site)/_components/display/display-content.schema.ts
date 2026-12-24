import * as z from "zod";
export const displayProgramSchema = z.enum(["terminal", "stats", "guestbook"]);
export const guestbookTabSchema = z.enum(["read", "write"]);
export type DisplayProgram = z.infer<typeof displayProgramSchema>;
