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
  postSaveSchema,
  type PostInput,
} from "#lib/shared/content/post.schema";
import {
  thoughtSaveSchema,
  type ThoughtInput,
} from "#lib/shared/content/thought.schema";
import { defaultDeskConfiguration } from "#lib/shared/desk/desk-defaults.const";
import { guestbookEntrySchema } from "#lib/shared/desk/desk.schema";

type ConfigRow = typeof configs.$inferInsert;

const welcomeBody: PostInput["content"] = [
  {
    type: "paragraph",
    content:
      "Write in blocks, keep the original language, and share when ready.",
  },
  { type: "bulletListItem", content: "Keep things simple." },
];
const welcomePost: PostInput = {
  published_at: "2026-09-13T09:00:00Z",
  status: "show",
  id: "81b3c675-2b76-4a94-b83a-7b768997e046",
  content: [
    {
      type: "heading",
      props: { level: 1 },
      content: "Welcome to the new editor",
    },
    ...welcomeBody,
  ],
};
const welcomeThought: ThoughtInput = {
  published_at: "2026-09-13T09:00:00Z",
  status: "show",
  id: "9e31da1e-723a-4e08-9801-7abd5eea8055",
  content: [
    { type: "heading", props: { level: 2 }, content: "A new space to write" },
    ...welcomeBody,
  ],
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

const sample = (n: number) =>
  ({
    published_at: sampleDate(n),
    status: n % 6 === 0 ? "hide" : "show",
  }) as const;
const testPosts = () =>
  Array.from({ length: 36 }, (_, index): PostInput => {
    const n = index + 1;
    return {
      ...sample(n),
      id: sampleId(1, n),
      content: [
        { type: "heading", props: { level: 1 }, content: `Test post ${n}` },
        {
          type: "paragraph",
          content: `Notebook entry ${n} for the archive.`,
        },
      ],
    };
  });
const testThoughts = () =>
  Array.from({ length: 36 }, (_, index): ThoughtInput => {
    const n = index + 1;
    return {
      ...sample(n),
      id: sampleId(2, n),
      content: [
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
  posts: [welcomePost, ...(testing ? testPosts() : [])],
  thoughts: [welcomeThought, ...(testing ? testThoughts() : [])],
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
      .values(data.thoughts.map((thought) => thoughtSaveSchema.parse(thought)));
  });
} finally {
  await db.$client.end();
}
