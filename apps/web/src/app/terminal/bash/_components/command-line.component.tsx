import * as stylex from "@stylexjs/stylex";
import { useLayoutEffect, useRef, type KeyboardEvent } from "react";

import { paths } from "#modules/routes/terminal/location.helper";
import { Prompt } from "#terminal/components/header/prompt.component";
import { useTerminalNavigation } from "#terminal/components/navigation/navigation.hook";
import { Screensaver } from "#terminal/components/workspace/screensaver.component";
import { common } from "#terminal/design/common.style";
import {
  ansi,
  terminalMedia as media,
} from "#terminal/design/tokens/terminal.stylex";

import type { ShellContext } from "./commands/command.helper";
import { useShell } from "./shell.hook";

const blink = stylex.keyframes({ "50%": { opacity: 0.15 } });
const styles = stylex.create({
  screen: { minHeight: 0 },
  liveScreen: { containerType: "size", flexGrow: 1 },
  text: { whiteSpace: "pre-wrap", overflowWrap: "anywhere" },
  live: { marginBlock: "0.25em", whiteSpace: "pre-wrap", color: ansi.green },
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
    animationIterationCount: "infinite",
  },
  controls: {
    marginTop: "auto",
    flex: "none",
    gap: "2ch",
    fontSize: { default: "inherit", [media.narrow]: 12 },
  },
  liveControls: {
    justifyContent: { default: "flex-start", [media.narrow]: "space-between" },
    fontSize: "clamp(12px, 1.95cqw, 1em)",
    columnGap: {
      default: "1ch",
      [media.narrow]: "0.15ch",
      [media.touch]: "0.15ch",
    },
    rowGap: 0,
    flexWrap: "wrap",
  },
  action: {
    minWidth: {
      default: "2.5ch",
      [media.touch]: "clamp(25px, 15cqw - 22px, 44px)",
    },
    paddingInline: "0.25ch",
  },
  symbol: {
    flexBasis: {
      default: "auto",
      "@container terminal (width < 500px)": "16%",
    },
  },
  hint: { marginInlineStart: "auto" },
});

export const CommandLine = ({
  context,
}: Readonly<{ context: ShellContext }>) => {
  const { authenticated, cwd } = context;
  const terminal = useTerminalNavigation();
  const { lines, live, busy, run, cancel, clear, recall, suggest } =
    useShell(context);
  const controls = live?.controls;
  const hasLiveOutput = Boolean(live);
  const field = useRef<HTMLInputElement>(null);
  const screen = useRef<HTMLDivElement>(null);
  const output = useRef<HTMLDivElement>(null);
  const lastTab = useRef("");
  useLayoutEffect(() => {
    field.current?.focus({ preventScroll: true });
  }, [cwd]);
  useLayoutEffect(() => {
    const viewport = screen.current;
    if (!viewport) return;
    const scrollToEnd = () => {
      viewport.scrollTop = viewport.scrollHeight;
    };
    scrollToEnd();
    if (!hasLiveOutput) return;
    const observer = new ResizeObserver(scrollToEnd);
    observer.observe(viewport);
    if (output.current) observer.observe(output.current);
    return () => observer.disconnect();
  }, [lines, busy, hasLiveOutput]);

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
          if (input.ownerDocument.getSelection()?.toString()) return;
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
    } else if (key === "Escape") terminal.tree();
    else if (controls) {
      const control = controls.find(({ keys }) =>
        keys.includes(key.length === 1 ? key.toLowerCase() : key),
      );
      if (!control) return;
      if (!event.repeat && !control.disabled) control.run();
    } else if (key === "Tab" && !event.shiftKey) tab();
    else if (!busy && (key === "ArrowDown" || key === "ArrowUp")) {
      input.value = recall(input.value, key === "ArrowDown" ? 1 : -1);
      input.setSelectionRange(input.value.length, input.value.length);
    } else return;
    event.preventDefault();
  };
  return (
    <div {...stylex.props(common.column)}>
      <div
        ref={screen}
        {...stylex.props(
          common.scroll,
          styles.screen,
          hasLiveOutput && styles.liveScreen,
        )}
      >
        <div
          role="log"
          aria-label="Command output"
          {...stylex.props(styles.text)}
        >
          {lines.map((line) => (
            <div key={line.id}>
              <Prompt authenticated={line.authenticated} cwd={line.cwd} />
              {line.command}
              {line.text && <p>{line.text}</p>}
            </div>
          ))}
        </div>
        {live && (
          <div ref={output} {...stylex.props(styles.live)}>
            {live.content}
          </div>
        )}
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
            <Prompt authenticated={authenticated} cwd={cwd} />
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
              placeholder={
                hasLiveOutput ? "Ctrl+C to exit" : busy ? "Working…" : " "
              }
              {...stylex.props(common.input, styles.field)}
            />
            {!busy && <span {...stylex.props(styles.cursor)} aria-hidden />}
          </label>
        </form>
      </div>
      {!busy && <Screensaver />}
      {controls ? (
        <footer
          {...stylex.props(common.row, styles.controls, styles.liveControls)}
        >
          {controls.map(({ keys, label, description, run, disabled }) => {
            const shortcuts = keys.map((key) => (key === " " ? "Space" : key));
            const hint = shortcuts.at(-1) ?? "";
            return (
              <button
                key={keys[0]}
                type="button"
                disabled={disabled}
                aria-label={description}
                aria-keyshortcuts={shortcuts.join(" ")}
                title={description ?? shortcuts.join(" / ")}
                onPointerDown={(event) => {
                  if (disabled) event.preventDefault();
                }}
                onClick={() => {
                  run();
                  field.current?.focus({ preventScroll: true });
                }}
                {...stylex.props(
                  common.control,
                  styles.action,
                  label.length === 1 && styles.symbol,
                )}
              >
                {label !== hint && (
                  <span
                    aria-hidden
                    {...stylex.props(common.dim, common.optional)}
                  >
                    [{hint.length === 1 ? hint.toUpperCase() : hint}]{" "}
                  </span>
                )}
                {label}
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => {
              cancel();
              field.current?.focus();
            }}
            {...stylex.props(common.control, common.inverse)}
          >
            Exit
          </button>
        </footer>
      ) : (
        <footer {...stylex.props(common.row, styles.controls)}>
          <button
            type="button"
            onClick={() => terminal.tree()}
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
            onClick={() => terminal.less(paths.help)}
            {...stylex.props(styles.hint, common.control, common.dim)}
          >
            help
          </button>
        </footer>
      )}
    </div>
  );
};
