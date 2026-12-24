import * as z from "zod";

import { recordConfigSchema } from "../audio/audio.schema";
import { defaultDictionary } from "../dictionary/dictionary.const";

const text = z.string().max(4000);
const webLink = z
  .url({ protocol: /^https?$/ })
  .max(2048)
  .nullable();
export const displayConfigSchema = z.object({
  terminalLines: z.array(text).min(1).max(30),
});
export const introConfigSchema = z.object({
  name: text,
  greeting: text,
  role: text,
  introduction: text,
  links: z.object({
    github: webLink,
    email: z
      .url({ protocol: /^mailto$/ })
      .max(2048)
      .nullable(),
    x: webLink,
    bilibili: webLink,
  }),
});
const booksConfigSchema = z.object({
  eyebrow: text,
  title: text,
  author: text,
});
const letterConfigSchema = z.object({
  heading: text,
  body: text,
  signature: text,
});
const emptyConfigSchema = z.object({}).strict();

export const deskItemDefinitions = {
  display: {
    name: "Display",
    defaultConfig: {
      terminalLines: [
        "whoami\nmiku00ee00 — still curious.",
        "const life = {\n  learning: true,\n  coffee: 'always'\n};",
        "cat today.txt\nlearn a little.\nmake something.",
      ],
    },
  },
  intro: {
    name: "Introduction",
    defaultConfig: {
      name: defaultDictionary.desk.author,
      greeting: "Hi there",
      role: "A little about life, as it happens.",
      introduction:
        "There’s no particular theme here. Just a few stories, passing thoughts, and things I don’t want to forget. Stay for a while, or drop by another day.",
      links: { github: null, email: null, x: null, bilibili: null },
    },
  },
  lamp: {
    name: "Lamp",
    defaultConfig: {},
  },
  record: {
    name: "Music",
    defaultConfig: recordConfigSchema.parse({}),
  },
  books: {
    name: "Posts",
    defaultConfig: {
      eyebrow: "NOTES & OBSERVATIONS",
      title: "Between\nthe lines.",
      author: "WORDS BY MIKU00EE00",
    },
  },
  letter: {
    name: "Thoughts",
    defaultConfig: {
      heading: "THINKING OUT LOUD",
      body: "Small thoughts,\neveryday ramblings,\nand whatever comes to mind.",
      signature: "— notes from my day",
    },
  },
  coffee: {
    name: "Coffee",
    defaultConfig: {},
  },
  pencil: {
    name: "Pencil",
    defaultConfig: {},
  },
} as const;
const identity = {
  id: z.string().min(1).max(100),
  name: z.string().min(1).max(80),
};
export const deskItemSchema = z.discriminatedUnion("type", [
  z.object({
    ...identity,
    type: z.literal("display"),
    config: displayConfigSchema,
  }),
  z.object({
    ...identity,
    type: z.literal("intro"),
    config: introConfigSchema,
  }),
  z.object({
    ...identity,
    type: z.literal("lamp"),
    config: emptyConfigSchema,
  }),
  z.object({
    ...identity,
    type: z.literal("record"),
    config: recordConfigSchema,
  }),
  z.object({
    ...identity,
    type: z.literal("books"),
    config: booksConfigSchema,
  }),
  z.object({
    ...identity,
    type: z.literal("letter"),
    config: letterConfigSchema,
  }),
  z.object({
    ...identity,
    type: z.literal("coffee"),
    config: emptyConfigSchema,
  }),
  z.object({
    ...identity,
    type: z.literal("pencil"),
    config: emptyConfigSchema,
  }),
]);
export type DeskItem = z.infer<typeof deskItemSchema>;
export type DeskItemType = DeskItem["type"];
export type IntroConfig = z.infer<typeof introConfigSchema>;
