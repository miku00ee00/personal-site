import { useAtom } from "jotai";

import { paths } from "#modules/routes/terminal/location.helper";
import type { TextFile } from "#terminal/helpers/files.helper";

import { draftText, parseDraft } from "./draft.helper";
import { guestbookDraftAtom } from "./guestbook.atom";

export const useDraftFile = (): TextFile => {
  const [draft, setDraft] = useAtom(guestbookDraftAtom);
  return {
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
};
