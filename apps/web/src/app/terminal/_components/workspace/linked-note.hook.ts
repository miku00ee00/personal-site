import { useEffect, useState } from "react";

import { readGuestbookFile } from "#lib/server/actions/visitor.actions";
import { noteFile, textFile, type TextFile } from "#terminal/lib/files.helper";

// A bookmarked note can be older than the first guestbook page.
export const useLinkedNote = (key?: string) => {
  const [linked, setLinked] = useState<TextFile>();
  useEffect(() => {
    if (!key) return;
    let active = true;
    void readGuestbookFile(key.slice("guestbook/".length))
      .then((note) => {
        if (active)
          setLinked(
            note
              ? noteFile(note)
              : textFile(key, "File no longer available.", "note.md"),
          );
      })
      .catch(() => {
        if (active) setLinked(textFile(key, "Could not open note.", "note.md"));
      });
    return () => {
      active = false;
    };
  }, [key]);
  if (!key) return;
  return linked?.key === key ? linked : textFile(key, "Reading…", "note.md");
};
