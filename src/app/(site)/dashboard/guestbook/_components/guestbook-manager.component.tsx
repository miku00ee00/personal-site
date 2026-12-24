"use client";
import * as stylex from "@stylexjs/stylex";
import Link from "next/link";
import { useState } from "react";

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
  const [pending, setPending] = useState(false);
  const [notice, setNotice] = useState("");
  const remove = async (id: string) => {
    setPending(true);
    try {
      await deleteGuestbookEntry(id);
      setNotice("");
    } catch {
      setNotice(copy.deleteFailed);
    } finally {
      setPending(false);
    }
  };
  return (
    <section {...stylex.props(styles.root)}>
      <h1>
        {copy.guestbook} ({total})
      </h1>
      {notice && <output>{notice}</output>}
      {entries.length === 0 && <p>{copy.noNotesOnPage}</p>}
      {entries.map((entry) => (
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
              disabled={pending}
              onClick={() => void remove(entry.id)}
              {...stylex.props(styles.button)}
            >
              {copy.delete}
            </button>
          </div>
        </article>
      ))}
      <nav aria-label="Guestbook pages" {...stylex.props(styles.actions)}>
        {page > 0 && <Link href={`?page=${page - 1}`}>Previous</Link>}
        {(page + 1) * 50 < total && (
          <Link href={`?page=${page + 1}`}>Next</Link>
        )}
      </nav>
    </section>
  );
}

const copy = defaultDictionary.desk;
