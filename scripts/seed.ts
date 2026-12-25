import { sql } from "drizzle-orm";
import { z } from "zod";

import {
  audioAssetKey,
  audioRecordSchema,
} from "#lib/server/audio/audio-record.schema";
import { createDb } from "#lib/server/db/db.factory";
import { configs, posts, thoughts } from "#lib/server/db/db.table";
import { playlist } from "#lib/shared/audio/playlist.const";
import {
  contentSaveSchema,
  type ContentKind,
  type ContentInput,
} from "#lib/shared/content/content.schema";
import { postSaveSchema } from "#lib/shared/content/post.schema";
import { defaultDeskConfiguration } from "#lib/shared/desk/desk-defaults.const";
import { guestbookEntrySchema } from "#lib/shared/desk/desk.schema";

type ConfigRow = typeof configs.$inferInsert;

const welcome = (kind: ContentKind): ContentInput => {
  const post = kind === "posts";
  return {
    id: post
      ? "81b3c675-2b76-4a94-b83a-7b768997e046"
      : "9e31da1e-723a-4e08-9801-7abd5eea8055",
    published_at: "2026-09-13T09:00:00Z",
    status: "show",
    content: [
      {
        type: "heading",
        props: { level: post ? 1 : 2 },
        content: post ? "Welcome to the new editor" : "A new space to write",
      },
      {
        type: "paragraph",
        content:
          "Write in blocks, keep the original language, and share when ready.",
      },
      { type: "bulletListItem", content: "Keep things simple." },
    ],
  };
};

const recordings = playlist.map((track): ConfigRow => ({
  key: audioAssetKey(track.id),
  value: audioRecordSchema.parse({
    title: track.title,
    artist: track.artist,
    playback_path: `${track.id}/${track.file}`,
    duration: track.duration,
    spectrum_path: `${track.id}/spectrum.bin`,
    description_path: `${track.id}/description.vtt`,
    status: "ready",
    created_at: "2026-09-13T00:00:00Z",
  }),
}));

const sampleDate = (n: number) =>
  new Date(Date.UTC(2026, 8, 13 - n, 9)).toISOString();
const sampleId = (group: number, n: number) =>
  `f${group}000000-0000-4000-8000-${String(n).padStart(12, "0")}`;

// Each collection spans two dashboard pages and includes hidden entries.
const testContent = (kind: ContentKind) =>
  Array.from({ length: 36 }, (_, index): ContentInput => {
    const n = index + 1;
    const post = kind === "posts";
    return {
      id: sampleId(post ? 1 : 2, n),
      published_at: sampleDate(n),
      status: n % 6 === 0 ? "hide" : "show",
      content: post
        ? [
            { type: "heading", props: { level: 1 }, content: `Test post ${n}` },
            {
              type: "paragraph",
              content: `Notebook entry ${n} for the archive.`,
            },
          ]
        : [
            {
              type: "paragraph",
              content: `Test thought ${n} without a heading.`,
            },
          ],
    };
  });

const testGuestbook = () =>
  Array.from({ length: 60 }, (_, index) => {
    const n = index + 1;
    return guestbookEntrySchema.parse({
      id: sampleId(3, n),
      date: sampleDate(n),
      name: `Visitor ${n}`,
      email: n % 2 ? "" : `visitor${n}@example.com`,
      message: `A note from visitor ${n}. Thanks for sharing your work!`,
    });
  });

const dataset = (testing: boolean) => ({
  posts: [welcome("posts"), ...(testing ? testContent("posts") : [])],
  thoughts: [welcome("thoughts"), ...(testing ? testContent("thoughts") : [])],
  configs: [
    { key: "desk.likes", value: testing ? 42 : 0 },
    { key: "desk.visits", value: testing ? 1250 : 0 },
    {
      key: "desk.guestbook",
      value: { entries: testing ? testGuestbook() : [], recent: [] },
    },
    ...recordings,
    ...(testing
      ? [{ key: "desk.configuration", value: defaultDeskConfiguration }]
      : []),
  ] satisfies ConfigRow[],
});

const [mode, guard] = z
  .union([
    z.tuple([z.literal("resetdb"), z.literal("--if-empty").optional()]),
    z.tuple([z.literal("test")]),
  ])
  .parse(process.argv.slice(2));

const db = createDb(z.url().parse(process.env.DATABASE_URL), 1);
try {
  const data = dataset(mode === "test");
  await db.transaction(async (tx) => {
    if (guard) {
      if (
        (await tx.$count(configs)) ||
        (await tx.$count(posts)) ||
        (await tx.$count(thoughts))
      )
        return;
    } else {
      await tx.execute(
        sql`TRUNCATE TABLE ${posts}, ${thoughts}, ${configs} RESTART IDENTITY`,
      );
    }
    await tx.insert(configs).values(data.configs);
    await tx
      .insert(posts)
      .values(data.posts.map((post) => postSaveSchema.parse(post)));
    await tx
      .insert(thoughts)
      .values(data.thoughts.map((thought) => contentSaveSchema.parse(thought)));
  });
} finally {
  await db.$client.end();
}
