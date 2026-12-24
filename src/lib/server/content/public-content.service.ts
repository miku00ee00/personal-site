import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { cache } from "react";
import { z } from "zod";

import { contentRecordSchema } from "#lib/shared/content/content-record.schema";
import { documentText } from "#lib/shared/content/document.helper";
import type { BlockDocument } from "#lib/shared/content/document.schema";

import { makePublicClient } from "../supabase.client";
import { contentListTag, publicPostTag } from "./content-cache.helper";

const postSummary = z
  .object({
    id: z.uuid(),
    published_at: z.string(),
    title: z.string().trim(),
    character_count: z.int().nonnegative(),
    excerpt: z.string(),
  })
  .transform(({ character_count, ...record }) => ({
    ...record,
    characterCount: character_count,
  }));

export async function listPublicPosts() {
  "use cache";
  cacheLife("hours");
  cacheTag(contentListTag("posts"));
  const client = makePublicClient();
  const posts: z.output<typeof postSummary>[] = [];
  for (;;) {
    const { data, error, count } = await client.rpc(
      "list_post_summaries",
      { start_at: posts.length },
      { count: "exact" },
    );
    if (error) throw error;
    const batch = postSummary.array().parse(data);
    posts.push(...batch);
    // PostgREST can cap a response below the RPC's 250-row batch size.
    if (!batch.length || (batch.length === count && count < 250)) return posts;
  }
}

export async function listPublicThoughts() {
  "use cache";
  cacheLife("hours");
  cacheTag(contentListTag("thoughts"));
  const client = makePublicClient();
  const items: {
    id: string;
    published_at: string;
    document: BlockDocument;
    characterCount: number;
  }[] = [];
  let total = Infinity;
  while (items.length < total) {
    const { data, error, count } = await client
      .from("thoughts")
      .select("id,published_at,content,status", { count: "exact" })
      .eq("status", "show")
      .order("published_at", { ascending: false })
      .order("id")
      .range(items.length, items.length + 249);
    if (error) throw error;
    total = count ?? total;
    if (!data.length) break;
    for (const row of data) {
      const { id, published_at, content } = contentRecordSchema.parse(row);
      items.push({
        id,
        published_at,
        document: content,
        characterCount: Array.from(documentText(content).replace(/\s/gu, ""))
          .length,
      });
    }
  }
  return items;
}

async function readCachedPublicPost(id: string) {
  "use cache";
  cacheLife("hours");
  cacheTag(publicPostTag(id));
  const { data, error } = await makePublicClient()
    .from("posts")
    .select("*")
    .eq("id", id)
    .eq("status", "show")
    .maybeSingle();
  if (error) throw error;
  return data ? contentRecordSchema.parse(data) : null;
}

// Deduplicate metadata and body reads, including UUID validation, within a request.
export const readPublicPost = cache(async (id: string) => {
  if (!z.uuid().safeParse(id).success) return null;
  return readCachedPublicPost(id.toLowerCase());
});
