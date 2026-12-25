import { useSetAtom } from "jotai";
import { useState } from "react";
import { toast } from "sonner";

import type { GuestbookEntry } from "#lib/shared/desk/desk.schema";
import { selectedRowAtom } from "#terminal/atoms/tree.atom";
import { noteFile } from "#terminal/helpers/files.helper";

import { Publish } from "./publish.component";

export const usePublication = (onPublished?: () => void) => {
  const [publishing, setPublishing] = useState(false);
  const select = useSetAtom(selectedRowAtom);
  const finish = (note?: GuestbookEntry) => {
    setPublishing(false);
    if (!note) return;
    select(noteFile(note).key);
    toast("Note published");
    onPublished?.();
  };
  return {
    publish: () => setPublishing(true),
    dialog: publishing && <Publish close={finish} />,
  };
};
