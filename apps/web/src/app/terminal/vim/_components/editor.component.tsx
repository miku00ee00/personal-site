import * as stylex from "@stylexjs/stylex";
import { clamp } from "es-toolkit";
import { useEffectEvent, useLayoutEffect, useRef, useState } from "react";
import { toast } from "sonner";

import { shutdown } from "#terminal/browser/desk.browser";
import { Dialog } from "#terminal/components/dialog.component";
import { Header } from "#terminal/components/header/header.component";
import { common } from "#terminal/design/common.style";
import {
  ansi,
  terminalMedia as media,
} from "#terminal/design/tokens/terminal.stylex";
import type { TextFile } from "#terminal/helpers/files.helper";

const styles = stylex.create({
  body: {
    flexGrow: "1",
    minHeight: 0,
    resize: "none",
    marginBlock: { default: "var(--line)", [media.short]: 3 },
    outlineStyle: "none",
    caretColor: ansi.green,
    lineHeight: 1.48,
    fontSize: { default: "inherit", [media.touch]: 16 },
    overflowWrap: "anywhere",
  },
  footer: {
    gap: { default: "1ch", [media.narrow]: "0.65ch" },
    fontSize: { default: "inherit", [media.narrow]: 12 },
    flex: "none",
    minHeight: { default: "var(--line)", [media.touch]: 36 },
  },
  prompt: {
    insetInline: "var(--inset)",
    insetBlockStart: "auto",
    insetBlockEnd: "var(--block-inset)",
    width: "auto",
    maxWidth: "none",
    margin: 0,
    borderWidth: 0,
    padding: 0,
    backgroundColor: ansi.background,
    color: ansi.text,
    "::backdrop": { backgroundColor: "transparent" },
  },
  confirm: {
    insetBlockStart: "auto",
    insetBlockEnd: "12%",
    marginBlock: 0,
    marginInline: "auto",
    paddingBlock: "0.7em",
    paddingInline: "1.25ch",
    borderWidth: 0,
    maxWidth: "94%",
    textAlign: "center",
    fontSize: { default: "inherit", [media.narrow]: 12 },
    boxShadow: "0 4px 20px #0006",
    "::backdrop": { backgroundColor: "transparent" },
  },
  choices: {
    justifyContent: "center",
    flexWrap: "wrap",
    gap: "1ch",
    marginTop: "0.25em",
  },
  push: { marginInlineStart: "auto" },
  label: { color: ansi.yellow },
  command: { minWidth: "2.5ch" },
  status: { flexShrink: 0, marginInlineEnd: "0.5ch" },
});

type Props = Readonly<{
  authenticated: boolean;
  file?: TextFile;
  exit: () => void;
  action?: { label: string; run: () => void };
}>;
type Change = { text: string; cursor: number };
const arrows = new Map([
  ["ArrowLeft", "h"],
  ["ArrowRight", "l"],
  ["ArrowUp", "k"],
  ["ArrowDown", "j"],
]);

export const Editor = ({ authenticated, file, exit, action }: Props) => {
  const [confirming, setConfirming] = useState<"exit" | "shutdown">();
  const shuttingDown = confirming === "shutdown";
  const question = shuttingDown
    ? "Shut down without saving?"
    : "Exit without saving?";
  const [buffer, setBuffer] = useState<string>();
  const [insert, setInsert] = useState(false);
  const [prompt, setPrompt] = useState<":" | "/">();
  const area = useRef<HTMLTextAreaElement>(null);
  const selection = useRef<[number, number] | null>(null);
  const undo = useRef<Change[]>([]);
  const pending = useRef("");
  const register = useRef("");
  const search = useRef("");
  const write = file?.write;
  const readonly = Boolean(file && !write);
  const saved = file?.body ?? "";
  const text = buffer ?? saved;
  const dirty = buffer !== undefined && text !== saved;

  useLayoutEffect(() => {
    const el = area.current;
    if (!el) return;
    if (prompt || confirming) {
      // Closing a native dialog can reset a read-only textarea's selection.
      selection.current ??= [el.selectionStart, el.selectionEnd];
      el.setSelectionRange(el.selectionStart, el.selectionStart);
      return;
    }
    el.focus({ preventScroll: true });
    if (selection.current) {
      el.setSelectionRange(...selection.current);
      selection.current = null;
    }
    // A read-only textarea hides its caret. Select the current character in normal mode.
    if (
      !insert &&
      el.selectionStart === el.selectionEnd &&
      el.selectionStart < el.value.length
    )
      el.setSelectionRange(el.selectionStart, el.selectionStart + 1);
  }, [prompt, insert, saved, confirming]);

  const save = () => {
    const error = !file
      ? "E32: No file name"
      : !write
        ? "E45: 'readonly' option is set"
        : write(text);
    if (error) {
      toast(error);
      return false;
    }
    setBuffer(undefined);
    toast(`Saved "${file?.key}" on this device`);
    return true;
  };
  const quit = (force = false) => {
    if (!force && dirty) setConfirming("exit");
    else exit();
  };
  const move = (index: number, length = 1) => {
    const el = area.current;
    if (!el) return;
    const start = clamp(index, 0, el.value.length);
    if (prompt) selection.current = [start, start + length];
    else el.setSelectionRange(start, start + length);
    const top =
      (el.value.slice(0, start).split("\n").length - 1) *
      parseFloat(getComputedStyle(el).lineHeight);
    if (start === el.value.length) {
      el.scrollTop = el.scrollHeight;
      return;
    }
    if (top < el.scrollTop) el.scrollTop = top;
    if (top > el.scrollTop + el.clientHeight - 32)
      el.scrollTop = top - el.clientHeight / 2;
  };
  const find = (term: string, start = 0) => {
    if (!term) return;
    search.current = term;
    const next = text.indexOf(term, start);
    const index = next === -1 ? text.indexOf(term) : next;
    if (index === -1) toast("Pattern not found");
    else move(index, term.length);
  };
  const execute = (command: string) => {
    setPrompt(undefined);
    if (prompt === "/") return find(command);
    switch (command.trim()) {
      case "q":
        return quit();
      case "q!":
        return quit(true);
      case "w":
      case "w!":
        save();
        break;
      case "wq":
      case "wq!":
      case "x":
        if (save()) exit();
        break;
      case "":
        break;
      default:
        toast(`E492: Not an editor command: ${command}`);
    }
  };
  const remember = () => {
    undo.current = [
      ...undo.current.slice(-49),
      { text, cursor: area.current?.selectionStart ?? 0 },
    ];
  };
  const edit = (offset = 0) => {
    if (readonly) return toast("E45: 'readonly' option is set");
    remember();
    setInsert(true);
    move((area.current?.selectionStart ?? 0) + offset, 0);
  };
  const keys = useEffectEvent((event: KeyboardEvent) => {
    const el = area.current;
    if (
      !el ||
      event.defaultPrevented ||
      event.isComposing ||
      event.altKey ||
      event.metaKey ||
      event.ctrlKey ||
      (event.target !== el && document.querySelector("dialog[open]"))
    )
      return;
    if (event.key === "Escape") {
      event.preventDefault();
      pending.current = "";
      setInsert(false);
      el.focus({ preventScroll: true });
      return;
    }
    if (insert) return;
    const key =
      event.key === "：" ||
      (event.shiftKey &&
        event.code === "Semicolon" &&
        [";", "Process", "Unidentified"].includes(event.key))
        ? ":"
        : (arrows.get(event.key) ?? event.key);
    if (key === ":" || key === "/") {
      event.preventDefault();
      pending.current = "";
      setPrompt(key);
      return;
    }
    if (event.target !== el || key.length !== 1) return;
    event.preventDefault();
    const cursor = el.selectionStart;
    const start = text.slice(0, cursor).lastIndexOf("\n") + 1;
    const end =
      text.indexOf("\n", cursor) < 0 ? text.length : text.indexOf("\n", cursor);
    const prefix = pending.current;
    pending.current = "";
    switch (key) {
      case "i":
        return edit();
      case "a":
        return edit(cursor < end ? 1 : 0);
      case "A":
        return edit(end - cursor);
      case "h":
        return move(Math.max(start, cursor - 1));
      case "l":
        return move(Math.min(end, cursor + 1));
      case "0":
        return move(start);
      case "$":
        return move(end);
      case "g":
        return move(0);
      case "G":
        return move(text.length);
      case "j":
      case "k": {
        if ((key === "k" && !start) || (key === "j" && end === text.length))
          return;
        const target =
          key === "k"
            ? text.slice(0, start - 1).lastIndexOf("\n") + 1
            : end + 1;
        return move(
          target +
            Math.min(cursor - start, text.slice(target).split("\n")[0].length),
        );
      }
      case "n":
        return find(search.current, cursor + 1);
      case "y":
      case "d":
        if (prefix !== key) {
          pending.current = key;
          return;
        }
        register.current = text.slice(start, end);
        if (key === "y") return toast("1 line yanked");
        break;
      case "p":
      case "u":
        break;
      default:
        return;
    }
    if (readonly) return toast("E45: 'readonly' option is set");
    if (key === "u") {
      const previous = undo.current.pop();
      if (!previous) return;
      el.value = previous.text;
      move(previous.cursor);
    } else {
      remember();
      if (key === "p")
        el.setRangeText(`\n${register.current}`, end, end, "end");
      else
        el.setRangeText(
          "",
          end === text.length && start ? start - 1 : start,
          Math.min(end + 1, text.length),
          "start",
        );
    }
    setBuffer(el.value);
  });
  useLayoutEffect(() => {
    // Escape must still reach Vim after focus moves to the header or toolbar.
    const handle = (event: KeyboardEvent) => keys(event);
    window.addEventListener("keydown", handle);
    return () => window.removeEventListener("keydown", handle);
  }, []);
  const editor = (
    <div {...stylex.props(common.column)}>
      <textarea
        ref={area}
        aria-label="Vim buffer"
        readOnly={!insert}
        value={text}
        spellCheck={false}
        autoCapitalize="none"
        autoComplete="off"
        onChange={(event) => setBuffer(event.target.value)}
        {...stylex.props(common.scroll, styles.body)}
      />
      {prompt ? (
        <div {...stylex.props(styles.footer)}>
          <Dialog
            aria-label="Vim prompt"
            {...stylex.props(styles.prompt)}
            onCancel={() => setPrompt(undefined)}
            onPointerDown={(event) => {
              if (!(event.target instanceof HTMLInputElement))
                event.preventDefault();
            }}
            onKeyDown={(event) => {
              if (event.key === "Tab") event.preventDefault();
            }}
          >
            <form
              {...stylex.props(common.row, styles.footer)}
              onSubmit={(event) => {
                event.preventDefault();
                execute(
                  event.currentTarget.querySelector("input")?.value ?? "",
                );
              }}
            >
              {prompt}
              <input
                autoFocus
                aria-label={prompt === ":" ? "Vim command" : "Find in file"}
                autoComplete="off"
                autoCapitalize="none"
                spellCheck={false}
                {...stylex.props(common.input)}
              />
              <button
                type="button"
                tabIndex={-1}
                {...stylex.props(common.control, common.textAction)}
                onClick={() => setPrompt(undefined)}
              >
                Cancel
              </button>
            </form>
          </Dialog>
        </div>
      ) : (
        <footer {...stylex.props(common.row, styles.footer)}>
          <span
            {...stylex.props(common.inverse, common.optional, styles.status)}
          >
            {insert ? "INSERT" : "NORMAL"}
          </span>
          <span
            {...stylex.props(
              common.ellipsis,
              common.dim,
              (dirty || readonly) && styles.label,
            )}
          >
            {readonly
              ? "[readonly]"
              : dirty
                ? "Unsaved"
                : file
                  ? "Local"
                  : "[No Name]"}
          </span>
          <button
            type="button"
            aria-label="Enter Vim command"
            onClick={() => {
              setInsert(false);
              setPrompt(":");
            }}
            {...stylex.props(
              common.control,
              common.textAction,
              styles.command,
              styles.push,
            )}
          >
            :
          </button>
          {!readonly && (
            <button
              type="button"
              onClick={() => (insert ? setInsert(false) : edit())}
              {...stylex.props(common.control, common.textAction)}
            >
              {insert ? "Done" : "Edit"}
            </button>
          )}
          {write && (
            <button
              type="button"
              onClick={() => {
                save();
                area.current?.focus({ preventScroll: true });
              }}
              {...stylex.props(common.control, common.textAction, common.green)}
            >
              Save
            </button>
          )}
          {action && (
            <button
              type="button"
              onClick={() => {
                if (!dirty || save()) action.run();
              }}
              {...stylex.props(common.control, common.textAction, styles.label)}
            >
              {action.label}
            </button>
          )}
          <button
            type="button"
            onClick={() => quit()}
            {...stylex.props(common.control, common.textAction)}
          >
            Exit
          </button>
        </footer>
      )}
      {confirming && (
        <Dialog
          aria-label={question}
          {...stylex.props(common.inverse, styles.confirm)}
          onCancel={() => setConfirming(undefined)}
        >
          <strong>{question}</strong>
          <div {...stylex.props(common.row, styles.choices)}>
            <button
              type="button"
              onClick={() => setConfirming(undefined)}
              {...stylex.props(common.control, common.textAction)}
            >
              Keep editing
            </button>
            <button
              type="button"
              onClick={shuttingDown ? shutdown : exit}
              {...stylex.props(common.control, common.textAction)}
            >
              {shuttingDown ? "Discard & shut down" : "Discard & exit"}
            </button>
          </div>
        </Dialog>
      )}
    </div>
  );
  return (
    <>
      <Header
        authenticated={authenticated}
        title={file?.key ? `vim ${file.key}` : "vim"}
        onShutdown={() => (dirty ? setConfirming("shutdown") : shutdown())}
      />
      {editor}
    </>
  );
};
