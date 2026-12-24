import { unionBy } from "es-toolkit";
import { useAtom } from "jotai";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { readGuestbook } from "#lib/server/actions/visitor.actions";
import type { GuestbookEntry } from "#lib/shared/desk/desk.schema";
import { defaultDictionary } from "#lib/shared/dictionary/dictionary.const";
import { paths } from "#lib/shared/terminal/location.helper";
import {
  draftText,
  parseDraft,
} from "#terminal/components/editor/draft.helper";
import { guestbookDraftAtom } from "#terminal/components/editor/guestbook.atom";
import type { Directory, TextFile } from "#terminal/lib/files.helper";

export const useGuestbook = (initial: Directory["guestbook"]) => {
  const [draft, setDraft] = useAtom(guestbookDraftAtom);
  const [book, setBook] = useState(initial);
  const [page, setPage] = useState(0);
  const [loading, setLoading] = useState(false);
  useEffect(() => {
    setBook(initial);
    setPage(0);
  }, [initial]);

  const file: TextFile = {
    kind: "text",
    key: paths.newNote,
    name: "new.md",
    body: draftText(draft),
    write: (text) => {
      const result = parseDraft(text);
      if (!result.draft) return result.error;
      setDraft(result.draft);
    },
  };
  const more = async () => {
    if (loading) return;
    setLoading(true);
    try {
      const next = await readGuestbook(page + 1);
      setBook((previous) => ({
        total: next.total,
        entries: unionBy(previous.entries, next.entries, (entry) => entry.id),
      }));
      setPage(page + 1);
    } catch {
      toast(defaultDictionary.desk.notesUnavailable);
    } finally {
      setLoading(false);
    }
  };
  const add = (note: GuestbookEntry) =>
    setBook((previous) => ({
      total: previous.total + 1,
      entries: [note, ...previous.entries],
    }));
  return { book, file, add, more, loading };
};
