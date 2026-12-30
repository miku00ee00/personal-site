import assert from "node:assert/strict";
import { test } from "node:test";

import { CONFIG_KEYS } from "#modules/config";

import { dataset } from "./content";
import { seedTarget } from "./target";

const id = "0123456789ab";
const bucket = `site-${id}`;
const local = {
  VERCEL: false,
  DATABASE_URL: `postgresql://site_${id}:secret@db.postgres.localhost.internal:5432/site_${id}`,
  S3_ENDPOINT: "http://caddy:8333",
  S3_BUCKET: bucket,
  S3_ACCESS_KEY_ID: bucket,
  S3_PUBLIC_URL: `https://objects.s3.localhost/${bucket}`,
};
const url = (key: string) =>
  `${local.S3_PUBLIC_URL}/${key.split("/").map(encodeURIComponent).join("/")}`;

await test("initial content is public and carries over to the development set", () => {
  const init = dataset("init", url);
  const dev = dataset("dev", url);
  for (const kind of ["posts", "thoughts"] as const) {
    const rows = dev[kind];
    assert.deepEqual(rows.slice(0, init[kind].length), init[kind]);
    assert.ok(init[kind].every((row) => row.status === "show"));
    assert.ok(rows.some((row) => row.status === "hide"));
    assert.equal(new Set(rows.map((row) => row.id)).size, rows.length);
    assert.ok(
      rows.every((row) => row.id && row.character_count > 0 && row.excerpt),
    );
  }
  assert.deepEqual(
    [
      init.posts.length,
      init.thoughts.length,
      dev.posts.length,
      dev.thoughts.length,
    ],
    [4, 6, 12, 20],
  );
  for (const data of [init, dev]) {
    assert.ok(data.configs.every((row) => row.key !== CONFIG_KEYS.PASSKEY));
  }
  for (const key of [CONFIG_KEYS.LIKES, CONFIG_KEYS.VISITS]) {
    assert.equal(init.configs.find((row) => row.key === key)?.value, 0);
  }
  assert.ok(
    JSON.stringify(dev.posts).includes(url("samples/雨上がり #1 + 100%.txt")),
  );
});

await test("only the matching local database and bucket allow development data", () => {
  assert.equal(seedTarget("init", undefined, local), "empty");
  assert.equal(seedTarget("dev", id, local), "local");
  assert.throws(() => seedTarget("dev", undefined, local));
  for (const override of [
    { VERCEL: true },
    { DATABASE_URL: local.DATABASE_URL.replace(".internal", ".example.org") },
    { DATABASE_URL: `${local.DATABASE_URL}?host=remote.example.org` },
    { S3_BUCKET: "another-bucket" },
    { S3_ENDPOINT: "https://example.org" },
  ]) {
    assert.throws(() => seedTarget("dev", id, { ...local, ...override }));
  }
});
