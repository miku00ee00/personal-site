"use server";
import { revalidatePath, updateTag } from "next/cache";
import { z } from "zod";

import {
  contentInputSchema,
  contentKindSchema,
  statusSchema,
  type ContentKind,
  type ContentInput,
} from "#lib/shared/content/content.schema";

import { withAuth } from "../auth/session.service";
import { contentListTag, publicPostTag } from "../content/content-cache.helper";
import {
  changeContentStatus,
  readContent,
  removeContent,
  writeContent,
} from "../content/content.service";

const identity = z.object({ kind: contentKindSchema, id: z.uuid() });
const statusChange = identity.extend({ status: statusSchema });

const refreshContent = (kind: ContentKind, id: string) => {
  updateTag(contentListTag(kind));
  if (kind === "posts") updateTag(publicPostTag(id.toLowerCase()));
  revalidatePath(`/dashboard/${kind}`);
  revalidatePath(`/${kind}`);
  if (kind === "posts") revalidatePath(`/posts/${id}`);
};

export const loadContent = withAuth(async (input: z.input<typeof identity>) => {
  const { kind, id } = identity.parse(input);
  return readContent(kind, id);
});

export const saveContent = withAuth(async (input: ContentInput) => {
  const content = contentInputSchema.parse(input);
  const id = await writeContent(content);
  if (id) refreshContent(content.kind, id);
  return id;
});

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
