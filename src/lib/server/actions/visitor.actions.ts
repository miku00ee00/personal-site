"use server";
import { z } from "zod";

import {
  guestbookSubmissionSchema,
  type GuestbookDraft,
} from "#lib/shared/desk/desk.schema";

import { db } from "../db/db.instance";
import { statistics } from "../db/db.view";
import {
  addGuestbookEntry,
  readPublicGuestbook,
} from "../desk/guestbook.service";
import { increment } from "../statistics/statistics.service";

const pageIndex = z.int().min(0).max(100000);
const submission = z.strictObject(guestbookSubmissionSchema.shape);

export const getStatistics = async () => {
  const [stats] = await db.select().from(statistics);
  return stats;
};

export const like = async () => increment("desk.likes");

export const readGuestbook = async (page: number) =>
  readPublicGuestbook(pageIndex.parse(page));

export const submitGuestbook = async (draft: GuestbookDraft) =>
  addGuestbookEntry(submission.parse(draft));
