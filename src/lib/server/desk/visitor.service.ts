import "server-only";
import * as z from "zod";

import {
  deskStatsSchema,
  guestbookPageSchema,
  guestbookResultSchema,
  type GuestbookDraft,
} from "#lib/shared/desk/desk.schema";

import { makeAdminClient, makePublicClient } from "../supabase.client";

export async function readDeskStats(signal: AbortSignal) {
  const { data, error } = await makePublicClient()
    .rpc("read_desk_stats")
    .abortSignal(signal);
  if (error) throw error;
  return deskStatsSchema.parse(data);
}

export async function readGuestbook(page: number, signal: AbortSignal) {
  const { data, error } = await makePublicClient()
    .rpc("read_guestbook", { page_index: page })
    .abortSignal(signal);
  if (error) throw error;
  return guestbookPageSchema.parse(data);
}

// Only these fixed operations may write on behalf of anonymous visitors.
export async function likeDesk() {
  const { data, error } = await makeAdminClient().rpc("like_desk");
  if (error) throw error;
  return z.int().nonnegative().parse(data);
}

export async function recordVisit({ path }: Readonly<{ path: string }>) {
  const { error } = await makeAdminClient().rpc("visit_desk", {
    page_path: path,
  });
  if (error) throw error;
  return null;
}

export async function submitGuestbook(entry: GuestbookDraft) {
  const { data, error } = await makeAdminClient().rpc("submit_guestbook", {
    author_name: entry.name,
    author_email: entry.email,
    github_username: entry.githubUsername ?? "",
    message_text: entry.message,
  });
  if (error) throw error;
  return guestbookResultSchema.parse(data);
}
