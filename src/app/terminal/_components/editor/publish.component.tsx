import * as stylex from "@stylexjs/stylex";
import { useAtom } from "jotai";
import { useState } from "react";

import { submitGuestbook } from "#lib/server/actions/visitor.actions";
import {
  guestbookSubmissionSchema,
  type GuestbookEntry,
} from "#lib/shared/desk/desk.schema";
import { defaultDictionary } from "#lib/shared/dictionary/dictionary.const";
import { common } from "#terminal/design/common.style";
import { ansi } from "#terminal/design/tokens/terminal.stylex";

import { Dialog } from "./dialog.component";
import { draftText } from "./draft.helper";
import { guestbookDraftAtom } from "./guestbook.atom";

const styles = stylex.create({
  dialog: {
    width: "min(58ch,94%)",
    maxHeight: "94%",
    padding: "1em",
    backgroundColor: ansi.background,
    color: ansi.text,
    borderColor: ansi.dim,
    borderWidth: 1,
    overflowWrap: "anywhere",
    "::backdrop": { backgroundColor: "#0009" },
  },
  draft: { whiteSpace: "pre-wrap", marginBlock: "0.75em" },
  actions: { gap: "2ch", marginTop: "0.75em" },
  warning: { color: ansi.yellow },
});

export const Publish = ({
  close,
}: Readonly<{ close: (entry?: GuestbookEntry) => void }>) => {
  const [draft, setDraft] = useAtom(guestbookDraftAtom);
  const [snapshot] = useState(draft);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const result = guestbookSubmissionSchema.safeParse(snapshot);
  const problem = result.success ? error : result.error.issues[0].message;
  const publish = async () => {
    if (!result.success || busy) return;
    setBusy(true);
    try {
      const saved = await submitGuestbook(result.data);
      if (!saved.ok) return setError(saved.error);
      setDraft((previous) =>
        draftText(previous) === draftText(snapshot)
          ? { ...previous, message: "" }
          : previous,
      );
      close(saved.entry);
    } catch {
      setError(defaultDictionary.desk.submitFailed);
    } finally {
      setBusy(false);
    }
  };
  return (
    <Dialog
      aria-label="Publish guestbook entry"
      {...stylex.props(styles.dialog)}
      onCancel={(event) => {
        event.preventDefault();
        if (!busy) close();
      }}
      onKeyDown={(event) => {
        if (
          busy ||
          event.nativeEvent.isComposing ||
          event.metaKey ||
          event.altKey
        )
          return;
        if (event.key.toLowerCase() === "y" && !event.ctrlKey && !event.repeat)
          void publish();
        if (
          event.key.toLowerCase() === "n" ||
          (event.key === "c" && event.ctrlKey)
        )
          close();
      }}
    >
      <b {...stylex.props(styles.warning)}>
        Your message, name, email and GitHub username will be public.
      </b>
      <p {...stylex.props(styles.draft)}>{draftText(snapshot)}</p>
      {problem && (
        <p role="alert" {...stylex.props(styles.warning)}>
          {problem}
        </p>
      )}
      <div {...stylex.props(common.row, styles.actions)}>
        Publish? [y/N]
        <button
          type="button"
          disabled={busy}
          onClick={() => close()}
          {...stylex.props(common.control, common.textAction)}
        >
          No
        </button>
        <button
          type="button"
          disabled={!result.success || busy}
          onClick={publish}
          {...stylex.props(common.control, common.textAction, common.green)}
        >
          {busy ? "Publishing…" : "Yes"}
        </button>
      </div>
    </Dialog>
  );
};
