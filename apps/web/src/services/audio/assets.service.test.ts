import * as Effect from "effect/Effect";
import { beforeEach, expect, test, vi } from "vitest";

import { runApp } from "#modules/app.layer";

import { queryPlaylist } from "./assets.service";

const { readAsset } = vi.hoisted(() => ({
  readAsset: vi.fn<(id: string) => Promise<{ id: string } | null>>(),
}));

vi.mock("server-only", () => ({}));
vi.mock("#modules/app.layer", () => ({
  runApp: Effect.runPromise,
  S3: Effect.succeed({
    listObjects: () =>
      Effect.succeed({
        CommonPrefixes: ["g", "b", "f", "c", "d", "a", "e"].map((id) => ({
          Prefix: `audio/${id}/`,
        })),
      }),
  }),
}));
vi.mock("./manifest.service", () => ({
  readAsset: (id: string) =>
    Effect.tryPromise({ try: () => readAsset(id), catch: (cause) => cause }),
}));

beforeEach(() => {
  readAsset.mockReset();
});

test("keeps six reads in flight and returns ready recordings in ID order", async () => {
  const second = Promise.withResolvers<void>();
  const others = Promise.withResolvers<void>();
  readAsset.mockImplementation(async (id) => {
    await (id === "b" ? second.promise : others.promise);
    return id === "b" ? null : { id };
  });

  const playlist = queryPlaylist.pipe(runApp);
  await vi.waitFor(() => expect(readAsset).toHaveBeenCalledTimes(6));
  second.resolve();
  await vi.waitFor(() => expect(readAsset).toHaveBeenCalledWith("g"));
  others.resolve();

  expect((await playlist).map((track) => track.id)).toEqual([
    "a",
    "c",
    "d",
    "e",
    "f",
    "g",
  ]);
});

test("rejects the playlist with the original storage error", async () => {
  const failure = new Error("Storage unavailable");
  readAsset.mockResolvedValue(null).mockRejectedValueOnce(failure);
  await expect(queryPlaylist.pipe(runApp)).rejects.toBe(failure);
});
