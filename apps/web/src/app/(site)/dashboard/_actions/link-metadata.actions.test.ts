import * as Effect from "effect/Effect";
import * as FetchHttpClient from "effect/http/FetchHttpClient";
import * as Layer from "effect/Layer";
import * as ManagedRuntime from "effect/ManagedRuntime";
import { afterAll, beforeEach, expect, test, vi } from "vitest";

const provider = vi.fn<typeof fetch>();
const app = ManagedRuntime.make(
  Layer.mergeAll(
    FetchHttpClient.layer,
    Layer.succeed(FetchHttpClient.Fetch, provider),
  ),
);
vi.mock("server-only", () => ({}));
vi.doMock("#/services/auth/session.service", () => ({
  requireAuth: Effect.void,
}));
vi.doMock("#modules/app.layer", async () => ({
  runApp: app.runPromise,
  getJson: (await import("#modules/http")).getJson,
}));
const { loadLinkMetadata } = await import("./link-metadata.actions");

afterAll(() => app.dispose());

const url = "https://example.org/article?a=1&b=2#title";
beforeEach(() => {
  provider.mockReset();
});

test("sends the complete URL to Microlink without caching or trace headers", async () => {
  provider.mockResolvedValue(
    Response.json({
      status: "success",
      data: {
        title: "a".repeat(501),
        image: { url: "data:text/plain,invalid" },
        logo: { url: "https://example.org/icon.png" },
      },
    }),
  );
  expect(await loadLinkMetadata(url)).toEqual({
    url,
    title: "a".repeat(500),
    description: "",
    siteName: "",
    image: "",
    icon: "https://example.org/icon.png",
  });
  expect(provider).toHaveBeenCalledTimes(1);
  const request = new Request(...provider.mock.calls[0]);
  const endpoint = new URL(request.url);
  expect(endpoint.origin + endpoint.pathname).toBe("https://api.microlink.io/");
  expect([...endpoint.searchParams]).toEqual([["url", url]]);
  expect(request.cache).toBe("no-store");
  expect([...request.headers]).toEqual([]);
});

test("rejects invalid links before requesting metadata", async () => {
  await expect(loadLinkMetadata("file:///example")).rejects.toThrow();
  expect(provider).not.toHaveBeenCalled();
});

test("reports provider failures without retrying", async () => {
  provider.mockResolvedValue(
    Response.json({ status: "success", data: {} }, { status: 429 }),
  );
  await expect(loadLinkMetadata(url)).rejects.toThrow(
    "Link metadata is unavailable.",
  );
  expect(provider).toHaveBeenCalledTimes(1);
});
