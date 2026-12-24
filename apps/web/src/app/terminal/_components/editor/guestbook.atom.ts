import { createStoredPreferenceAtom } from "#atoms/storage/stored-preference.atom";
import {
  emptyGuestbookDraft,
  guestbookDraftSchema,
} from "#lib/shared/desk/desk.schema";

export const guestbookDraftAtom = createStoredPreferenceAtom(
  "redesign:guestbook-draft:v1",
  emptyGuestbookDraft,
  guestbookDraftSchema,
);
