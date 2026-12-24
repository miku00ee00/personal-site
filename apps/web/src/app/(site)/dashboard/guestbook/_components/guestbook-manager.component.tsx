"use client";
import * as stylex from "@stylexjs/stylex";
import Link from "next/link";
import { startTransition, useOptimistic } from "react";
import { toast } from "sonner";

import { deleteGuestbookEntry } from "#lib/server/actions/guestbook.actions";
import type { GuestbookEntry } from "#lib/shared/desk/desk.schema";
import { defaultDictionary } from "#lib/shared/dictionary/dictionary.const";
import { color } from "#site/design/tokens/color.stylex";
import { shape, space } from "#site/design/tokens/layout.stylex";

const styles = stylex.create({
  root: { padding: space.lg },
  entry: {
    paddingBlock: space.md,
    borderBottomWidth: "1px",
    borderBottomStyle: "solid",
    borderBottomColor: color.line,
  },
  byline: {
    display: "flex",
    flexWrap: "wrap",
    gap: space.sm,
    color: color.muted,
  },
  message: {
    whiteSpace: "pre-wrap",
    overflowWrap: "anywhere",
    marginBlock: space.sm,
  },
  actions: { display: "flex", gap: space.md, paddingBlock: space.sm },
  button: {
    borderWidth: "1px",
    borderStyle: "solid",
    borderColor: color.line,
    borderRadius: shape.small,
    padding: space.xs,
    backgroundColor: color.surface,
    color: color.text,
  },
});

export function GuestbookManager({
  entries,
  total,
  page,
}: Readonly<{
  entries: readonly GuestbookEntry[];
  total: number;
  page: number;
}>) {
  const [notes, hide] = useOptimistic(entries, (current, id: string) =>
    current.filter((entry) => entry.id !== id),
  );
  const count = total - (entries.length - notes.length);
  const remove = (id: string) => {
    if (!confirm("Delete this guestbook entry?")) return;
    startTransition(async () => {
      hide(id);
      try {
        await deleteGuestbookEntry(id);
        toast.success("Note deleted.");
      } catch {
        toast.error(copy.deleteFailed);
      }
    });
  };
  return (
    <section {...stylex.props(styles.root)}>
      <h1>
        {copy.guestbook} ({count})
      </h1>
      {notes.length === 0 && <p>{copy.noNotesOnPage}</p>}
      {notes.map((entry) => (
        <article key={entry.id} {...stylex.props(styles.entry)}>
          <div {...stylex.props(styles.byline)}>
            <strong>{entry.name || "Anonymous"}</strong>
            <span>{entry.email}</span>
            <time dateTime={entry.date}>{entry.date.slice(0, 10)}</time>
          </div>
          <p {...stylex.props(styles.message)}>{entry.message}</p>
          <div {...stylex.props(styles.actions)}>
            <button
              type="button"
              onClick={() => remove(entry.id)}
              {...stylex.props(styles.button)}
            >
              {copy.delete}
            </button>
          </div>
        </article>
      ))}
      <nav aria-label="Guestbook pages" {...stylex.props(styles.actions)}>
        {page > 0 && <Link href={`?page=${page - 1}`}>Previous</Link>}
        {(page + 1) * 50 < count && (
          <Link href={`?page=${page + 1}`}>Next</Link>
        )}
      </nav>
    </section>
  );
}

const copy = defaultDictionary.desk;
