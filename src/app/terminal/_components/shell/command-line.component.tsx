import * as stylex from "@stylexjs/stylex";
import { useLayoutEffect, useRef, type KeyboardEvent } from "react";

import { paths } from "#lib/shared/terminal/location.helper";
import { common } from "#terminal/design/common.style";
import {
  ansi,
  terminalMedia as media,
} from "#terminal/design/tokens/terminal.stylex";

import { Prompt } from "./prompt.component";
import { useShell, type ShellActions, type ShellContext } from "./shell.hook";

const blink = stylex.keyframes({ "50%": { opacity: 0.15 } });
const styles = stylex.create({
  screen: { minHeight: 0 },
  text: { whiteSpace: "pre-wrap", overflowWrap: "anywhere" },
  entry: {
    cursor: "text",
    display: "grid",
    gridTemplateColumns: "auto minmax(0, 1fr)",
    minHeight: "var(--line)",
    alignItems: "center",
  },
  field: {
    minWidth: 0,
    height: "var(--line)",
    gridColumn: 2,
    gridRow: 1,
    caretColor: {
      default: ansi.text,
      ":focus:placeholder-shown": "transparent",
    },
  },
  cursor: {
    gridColumn: 2,
    gridRow: 1,
    pointerEvents: "none",
    display: {
      default: "none",
      ":is(input:focus:placeholder-shown + *)": "block",
    },
    width: "1ch",
    height: "1.1em",
    backgroundColor: ansi.text,
    animationName: blink,
    animationDuration: "1.2s",
    animationTimingFunction: "step-end",
    animationIterationCount: { default: "infinite", [media.reduce]: 1 },
  },
  steady: { animationName: "none" },
  controls: {
    marginTop: "auto",
    flex: "none",
    gap: "2ch",
    fontSize: { default: "inherit", [media.narrow]: 12 },
  },
  hint: { marginInlineStart: "auto" },
});

type Props = Readonly<{
  active: boolean;
  blink: boolean;
  context: ShellContext;
  actions: ShellActions;
}>;

export const CommandLine = ({ active, blink, context, actions }: Props) => {
  const { admin, cwd } = context;
  const { lines, busy, run, cancel, clear, recall, suggest } = useShell(
    context,
    actions,
  );
  const field = useRef<HTMLInputElement>(null);
  const screen = useRef<HTMLDivElement>(null);
  const lastTab = useRef("");
  useLayoutEffect(() => {
    if (active) field.current?.focus({ preventScroll: true });
  }, [active, cwd]);
  useLayoutEffect(() => {
    if (active && screen.current)
      screen.current.scrollTop = screen.current.scrollHeight;
  }, [lines, active, busy]);

  const tab = () => {
    const input = field.current;
    if (!input || busy) return;
    const cursor = input.selectionStart ?? input.value.length;
    const result = suggest(
      input.value,
      cursor,
      lastTab.current === `${cursor}:${input.value}`,
    );
    input.value = result.value;
    input.setSelectionRange(result.cursor, result.cursor);
    input.focus();
    lastTab.current = `${result.cursor}:${result.value}`;
  };
  const keys = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.nativeEvent.isComposing || event.altKey || event.metaKey) return;
    const input = event.currentTarget;
    const key = event.key;
    if (key !== "Tab") lastTab.current = "";
    if (event.ctrlKey) {
      switch (key.toLowerCase()) {
        case "c":
          if (window.getSelection()?.toString()) return;
          cancel();
          input.value = "";
          break;
        case "l":
          clear();
          break;
        case "a":
          input.setSelectionRange(0, 0);
          break;
        case "e":
          input.setSelectionRange(input.value.length, input.value.length);
          break;
        case "u":
          input.setRangeText("", 0, input.selectionEnd ?? 0, "start");
          break;
        default:
          return;
      }
    } else if (key === "Escape") actions.back();
    else if (key === "Tab" && !event.shiftKey) tab();
    else if (!busy && (key === "ArrowDown" || key === "ArrowUp")) {
      input.value = recall(input.value, key === "ArrowDown" ? 1 : -1);
      input.setSelectionRange(input.value.length, input.value.length);
    } else return;
    event.preventDefault();
  };
  return (
    <div hidden={!active} {...stylex.props(common.column)}>
      <div ref={screen} {...stylex.props(common.scroll, styles.screen)}>
        <div
          role="log"
          aria-label="Command output"
          {...stylex.props(styles.text)}
        >
          {lines.map((line) => (
            <div key={line.id}>
              <Prompt admin={line.admin} cwd={line.cwd} />
              {line.command}
              {line.text && <p>{line.text}</p>}
            </div>
          ))}
        </div>
        <form
          onSubmit={(event) => {
            event.preventDefault();
            const input = field.current;
            if (!input || busy) return;
            lastTab.current = "";
            const command = input.value;
            input.value = "";
            void run(command);
          }}
        >
          <label {...stylex.props(styles.entry)}>
            <Prompt admin={admin} cwd={cwd} />
            <input
              ref={field}
              aria-label="Terminal command"
              autoComplete="off"
              autoCapitalize="none"
              spellCheck={false}
              onInput={() => {
                lastTab.current = "";
              }}
              onKeyDown={keys}
              readOnly={busy}
              placeholder={busy ? "Working…" : " "}
              {...stylex.props(common.input, styles.field)}
            />
            {!busy && (
              <span
                {...stylex.props(styles.cursor, !blink && styles.steady)}
                aria-hidden
              />
            )}
          </label>
        </form>
      </div>
      <footer {...stylex.props(common.row, styles.controls)}>
        <button
          type="button"
          onClick={() => actions.back()}
          {...stylex.props(common.control, common.inverse)}
        >
          [Esc] Tree
        </button>
        <button
          type="button"
          onClick={tab}
          {...stylex.props(common.control, common.dim)}
        >
          Tab
        </button>
        <span {...stylex.props(common.dim, common.optional)}>
          ↑↓ History · Ctrl+C Cancel
        </span>
        <button
          type="button"
          onClick={() => actions.open("less", paths.help)}
          {...stylex.props(styles.hint, common.control, common.dim)}
        >
          help
        </button>
      </footer>
    </div>
  );
};
