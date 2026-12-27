import { z } from "zod";

import { parseTerminalHash, terminalHash } from "./location.helper";

// Only canonical terminal paths cross the frame boundary.
const hash = z
  .string()
  .max(512)
  .refine((value) => terminalHash(parseTerminalHash(value)) === value);

export const terminalMessage = z.discriminatedUnion("type", [
  z.object({ type: z.literal("terminal:ready") }),
  z.object({ type: z.literal("terminal:toggle") }),
  z.object({ type: z.literal("terminal:shutdown") }),
  z.object({ type: z.literal("terminal:bird-won") }),
  z.object({
    type: z.literal("terminal:navigate"),
    hash,
  }),
  z.object({ type: z.literal("terminal:lamp"), on: z.boolean() }),
  z.object({ type: z.literal("terminal:music"), playing: z.boolean() }),
]);

export const deskMessage = z.object({
  type: z.literal("desk:state"),
  hash,
  enlarged: z.boolean(),
  player: z
    .object({ title: z.string(), active: z.boolean(), error: z.boolean() })
    .nullable(),
});
export type DeskState = z.infer<typeof deskMessage>;
export type TerminalMessage = z.infer<typeof terminalMessage>;
