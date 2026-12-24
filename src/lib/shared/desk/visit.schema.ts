import * as z from "zod";

export const visitSchema = z.strictObject({
  path: z
    .string()
    .regex(
      /^\/(?:thoughts|posts(?:\/[0-9a-fA-F]{8}(?:-[0-9a-fA-F]{4}){3}-[0-9a-fA-F]{12})?)?$/,
    ),
});
