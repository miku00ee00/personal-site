import "server-only";
import { randomUUID } from "node:crypto";

import { eq } from "drizzle-orm";
import { z } from "zod";

import {
  guestbookPageSchema,
  guestbookEntrySchema,
  type GuestbookDraft,
} from "#lib/shared/desk/desk.schema";

import { requireAdmin } from "../auth/session.service";
import { db } from "../db/db.instance";
import { configs } from "../db/db.table";
import { readConfig } from "./config.service";

const key = "desk.guestbook";
const bookSchema = z.object({
  // Keep previously hidden notes private across subsequent writes.
  entries: z.array(
    guestbookEntrySchema.extend({
      status: z.enum(["show", "hide"]).optional(),
    }),
  ),
  recent: z.array(z.string()),
});
type Book = z.infer<typeof bookSchema>;

const updateBook = async (change: (book: Book) => Book | null) =>
  db.transaction(async (tx) => {
    const row = (
      await tx.select().from(configs).where(eq(configs.key, key)).for("update")
    ).at(0);
    const value = change(bookSchema.parse(row?.value));
    if (!value) return false;
    await tx.update(configs).set({ value }).where(eq(configs.key, key));
    return true;
  });
const readBook = async () => bookSchema.parse(await readConfig(key));
const pageOf = (entries: Book["entries"], page: number) => ({
  entries: entries.slice(page * 50, (page + 1) * 50),
  total: entries.length,
});

export const listManagedGuestbook = async (page: number) => {
  await requireAdmin();
  return pageOf((await readBook()).entries, page);
};
export const removeGuestbookEntry = async (id: string) =>
  updateBook((book) => ({
    ...book,
    entries: book.entries.filter((entry) => entry.id !== id),
  }));

export const readPublicNote = async (id: string) => {
  const entry = (await readBook()).entries.find(
    (item) => item.id === id && item.status !== "hide",
  );
  return entry ? guestbookEntrySchema.parse(entry) : null;
};

export const readPublicGuestbook = async (page: number) => {
  const book = await readBook();
  const entries = book.entries
    .filter((item) => item.status !== "hide")
    .sort(
      (a, b) =>
        Date.parse(b.date) - Date.parse(a.date) || b.id.localeCompare(a.id),
    );
  return guestbookPageSchema.parse(pageOf(entries, page));
};
export const addGuestbookEntry = async (entry: GuestbookDraft) => {
  const note = {
    ...entry,
    githubUsername: entry.githubUsername ?? "",
    id: randomUUID(),
    date: new Date().toISOString(),
  };
  const saved = await updateBook((book) => {
    const now = new Date();
    const recent = book.recent.filter(
      (time) => Date.parse(time) > now.getTime() - 60000,
    );
    if (recent.length >= 10) return null;
    const date = now.toISOString();
    return {
      entries: [note, ...book.entries],
      recent: [...recent, date],
    };
  });
  return saved
    ? { ok: true as const, entry: note }
    : {
        ok: false as const,
        error: "Too many notes. Please try again shortly.",
      };
};
