import { createStoredPreferenceAtom } from "#atoms/storage/stored-preference.atom";

import { emptyGuestbookDraft, guestbookDraftSchema } from "./draft.schema";

export const guestbookDraftAtom = createStoredPreferenceAtom(
  "guestbook-draft",
  emptyGuestbookDraft,
  guestbookDraftSchema,
);
