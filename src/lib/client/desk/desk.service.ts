import * as z from "zod";

import {
  deskStatsSchema,
  guestbookPageSchema,
  guestbookResultSchema,
  type GuestbookDraft,
} from "#lib/shared/desk/desk.schema";

import { postOptions } from "./visitor.service";

async function request<T>(
  path: string,
  options: RequestInit,
  schema: z.ZodType<T>,
): Promise<T> {
  const response = await fetch(`/api/desk/${path}`, options);
  if (!response.ok) throw new Error("Desk request failed.");
  return schema.parse(await response.json());
}
export function readDeskStats(signal: AbortSignal) {
  return request("stats", { signal }, deskStatsSchema);
}
export function likeDesk() {
  return request("like", postOptions({}), z.int().nonnegative());
}
export function readGuestbook(page: number, signal: AbortSignal) {
  return request(`guestbook?page=${page}`, { signal }, guestbookPageSchema);
}
export function submitGuestbook(draft: GuestbookDraft) {
  return request("guestbook", postOptions(draft), guestbookResultSchema);
}
