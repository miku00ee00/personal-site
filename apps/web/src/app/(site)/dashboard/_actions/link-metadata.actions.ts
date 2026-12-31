"use server";
import * as Effect from "effect/Effect";
import { z } from "zod";

import { requireAuth } from "#/services/auth/session.service";
import { getJson, runApp } from "#modules/app.layer";
import {
  linkMetadataSchema,
  webUrlSchema,
} from "#modules/content/link-metadata.schema";

const responseSchema = z.object({
  status: z.literal("success"),
  data: z.object({
    title: z.string().nullish(),
    description: z.string().nullish(),
    publisher: z.string().nullish(),
    image: z.object({ url: z.string().nullish() }).nullish(),
    logo: z.object({ url: z.string().nullish() }).nullish(),
  }),
});

export const loadLinkMetadata = async (input: string) =>
  requireAuth.pipe(
    Effect.andThen(
      Effect.gen(function* () {
        const url = yield* Effect.try(() => webUrlSchema.parse(input));
        const body = yield* getJson(
          "https://api.microlink.io/",
          { url },
          { cache: "no-store" },
        ).pipe(
          Effect.timeout("12 seconds"),
          Effect.mapError(() => new Error("Link metadata is unavailable.")),
        );
        const { data } = yield* Effect.try(() => responseSchema.parse(body));
        return yield* Effect.try(() =>
          linkMetadataSchema.parse({
            url,
            title: (data.title ?? "").slice(0, 500),
            description: (data.description ?? "").slice(0, 2000),
            siteName: (data.publisher ?? "").slice(0, 200),
            image: webUrlSchema.safeParse(data.image?.url).success
              ? data.image?.url
              : "",
            icon: webUrlSchema.safeParse(data.logo?.url).success
              ? data.logo?.url
              : "",
          }),
        );
      }),
    ),
    runApp,
  );
