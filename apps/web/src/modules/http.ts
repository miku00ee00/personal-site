import "server-only";
import * as Effect from "effect/Effect";
import * as FetchHttpClient from "effect/http/FetchHttpClient";
import * as HttpClient from "effect/http/HttpClient";
import type * as UrlParams from "effect/http/UrlParams";

// Keep the request in scope until the body is decoded, including on timeout.
export const getJson = Effect.fn(
  function* (
    endpoint: string,
    urlParams: UrlParams.Input,
    options: Pick<RequestInit, "cache" | "redirect">,
  ) {
    const client = (yield* HttpClient.HttpClient).pipe(
      HttpClient.filterStatusOk,
      HttpClient.withScope,
    );
    const response = yield* client
      .get(endpoint, { urlParams })
      .pipe(Effect.provideService(FetchHttpClient.RequestInit, options));
    return yield* response.json;
  },
  Effect.scoped,
  Effect.provideService(HttpClient.TracerPropagationEnabled, false),
);
