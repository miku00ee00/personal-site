import { useSetAtom } from "jotai";
import { useState } from "react";
import { toast } from "sonner";

import type { GuestbookEntry } from "#modules/config";
import { selectedRowAtom } from "#terminal/atoms/tree.atom";
import { noteKey } from "#terminal/helpers/filesystem.helper";

import { Publish } from "./publish.component";

export const usePublication = (onPublished?: () => void) => {
  const [publishing, setPublishing] = useState(false);
  const select = useSetAtom(selectedRowAtom);
  const finish = (note?: GuestbookEntry) => {
    setPublishing(false);
    if (!note) return;
    select(noteKey(note.id));
    toast("Note published");
    onPublished?.();
  };
  return {
    publish: () => setPublishing(true),
    dialog: publishing && <Publish close={finish} />,
  };
};
