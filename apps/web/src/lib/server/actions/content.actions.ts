"use server";
import { revalidatePath, updateTag } from "next/cache";
import { z } from "zod";

import {
  contentKindSchema,
  contentSaveSchema,
  statusSchema,
  type ContentKind,
  type ContentInput,
} from "#lib/shared/content/content.schema";
import { postSaveSchema } from "#lib/shared/content/post.schema";

import { withAuth } from "../auth/session.service";
import { CACHE_TAGS } from "../cache/cache-tags.const";
import {
  changeContentStatus,
  readContent,
  removeContent,
  writePost,
  writeThought,
} from "../content/content.service";

const identity = z.object({ kind: contentKindSchema, id: z.uuid() });
const statusChange = identity.extend({ status: statusSchema });

const refreshContent = (kind: ContentKind, id: string) => {
  updateTag(CACHE_TAGS[kind]);
  if (kind === "posts") updateTag(CACHE_TAGS.post(id));
  revalidatePath(`/dashboard/${kind}`);
};

export const loadContent = withAuth(async (input: z.input<typeof identity>) => {
  const { kind, id } = identity.parse(input);
  return readContent(kind, id);
});

export const saveContent = withAuth(
  async (input: ContentInput & { kind: ContentKind }) => {
    const kind = contentKindSchema.parse(input.kind);
    let id: string | undefined;
    try {
      id =
        kind === "posts"
          ? await writePost(postSaveSchema.parse(input))
          : await writeThought(contentSaveSchema.parse(input));
    } catch (error) {
      if (error instanceof z.ZodError)
        return { error: error.issues[0]?.message ?? "Check your content." };
      throw error;
    }
    if (id) refreshContent(kind, id);
    return { id };
  },
);

export const deleteContent = withAuth(
  async (input: z.input<typeof identity>) => {
    const { kind, id } = identity.parse(input);
    await removeContent(kind, id);
    refreshContent(kind, id);
  },
);

export const setContentStatus = withAuth(
  async (input: z.input<typeof statusChange>) => {
    const { kind, id, status } = statusChange.parse(input);
    const changed = await changeContentStatus(kind, id, status);
    refreshContent(kind, id);
    return changed;
  },
);
