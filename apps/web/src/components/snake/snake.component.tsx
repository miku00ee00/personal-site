"use client";

import * as stylex from "@stylexjs/stylex";
import {
  useEffect,
  useEffectEvent,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import { defaults, type SnakeOptions } from "./options.helper";
import { defaultPalette, type SnakePalette } from "./palette";
import type { SnakeStatus } from "./player.helper";
import { createSnake, type SnakeGame } from "./snake.browser";

const styles = stylex.create({
  panel: {
    containerType: "inline-size",
    width: "100%",
    fontFamily: "ui-monospace, monospace",
    fontVariantNumeric: "tabular-nums",
  },
  status: {
    display: "flex",
    alignItems: "center",
    gap: "1ch",
    paddingInline: "0.75ch",
    lineHeight: 1.9,
    fontSize: "min(1em, 6cqw)",
    whiteSpace: "nowrap",
  },
  mode: { fontWeight: 700, marginInlineEnd: "auto" },
  board: {
    display: "block",
    width: "100%",
    marginInline: "auto",
    outlineWidth: "1px",
    outlineStyle: "solid",
    outlineOffset: -1,
  },
  actions: {
    display: { default: "flex", "@container (width < 500px)": "grid" },
    gridTemplateColumns: "repeat(6, minmax(0, 1fr))",
    fontSize: "clamp(12px, 4.5cqw, 1em)",
    justifyContent: "space-evenly",
    gap: "0.25ch",
    paddingBlock: 4,
  },
  button: (hover: string) => ({
    cursor: { default: "pointer", ":disabled": "default" },
    opacity: { default: null, ":disabled": 0.4 },
    color: "inherit",
    backgroundColor: { default: "transparent", ":hover:enabled": hover },
    minWidth: 0,
    paddingInline: "0.35ch",
    minHeight: 32,
    borderWidth: 0,
    font: "inherit",
  }),
  action: { gridColumn: "span 2" },
});

type Control = {
  label: string;
  description?: string;
  disabled?: boolean;
  keys: string[];
  run: () => void;
};

type Props = SnakeOptions & {
  palette?: SnakePalette;
  controls?: boolean | ((buttons: Control[]) => void);
  focusOnMount?: boolean;
  maxBoardHeight?: string;
  onError?: (error: unknown) => void;
};

const buttonsFor = (
  game: SnakeGame,
  auto: boolean,
  paused: boolean,
  over: boolean,
): Control[] => {
  const controls: Control[] = [
    {
      label: "←",
      description: "Left",
      keys: ["ArrowLeft", "a"],
      run: () => game.turn("Left"),
    },
    {
      label: "↑",
      description: "Up",
      keys: ["ArrowUp", "w"],
      run: () => game.turn("Up"),
    },
    {
      label: "↓",
      description: "Down",
      keys: ["ArrowDown", "s"],
      run: () => game.turn("Down"),
    },
    {
      label: "→",
      description: "Right",
      keys: ["ArrowRight", "d"],
      run: () => game.turn("Right"),
    },
    {
      label: "-",
      description: "Slower",
      keys: ["-"],
      run: () => game.changeSpeed(-1),
    },
    {
      label: "+",
      description: "Faster",
      keys: ["=", "+"],
      run: () => game.changeSpeed(1),
    },
    {
      label: auto ? "Manual" : "Auto",
      keys: ["m"],
      run: () => game.setAuto(!auto),
    },
    {
      label: paused ? "Resume" : "Pause",
      keys: [" "],
      run: paused ? game.resume : game.pause,
    },
  ];
  return [
    ...controls.map((button) => ({ ...button, disabled: over })),
    { label: "Reset", keys: ["r"], run: game.reset },
  ];
};

const statusLabel = ({ paused, over, auto, won }: SnakeStatus) => {
  if (over) return won ? "You win" : "Game over";
  if (paused) return "Paused";
  return auto ? "Auto" : "Snake";
};

export const Snake = ({
  width = defaults.width,
  height = defaults.height,
  auto = defaults.auto,
  speed = defaults.speed,
  palette,
  controls = true,
  focusOnMount = false,
  maxBoardHeight,
  onError,
}: Props) => {
  const colors = { ...defaultPalette, ...palette };
  const currentPalette = useEffectEvent(() => palette);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [game, setGame] = useState<SnakeGame>();
  const [status, setStatus] = useState<SnakeStatus>();
  const [failed, setFailed] = useState(false);
  const reportError = useEffectEvent((error: unknown) => onError?.(error));

  useEffect(() => {
    if (focusOnMount) canvas.current?.focus({ preventScroll: true });
  }, [focusOnMount]);

  useEffect(() => {
    if (!canvas.current) return;
    const abort = new AbortController();
    const { signal } = abort;
    setFailed(false);
    setGame(undefined);
    setStatus(undefined);
    void createSnake(canvas.current, {
      width,
      height,
      auto,
      speed,
      palette: currentPalette(),
      signal,
      onChange: setStatus,
    })
      .then((instance) => {
        if (signal.aborted) return;
        setGame(instance);
        setStatus(instance.status);
      })
      .catch((error: unknown) => {
        if (signal.aborted) return;
        setFailed(true);
        reportError(error);
      });
    return () => abort.abort();
  }, [width, height, auto, speed]);

  useEffect(() => {
    game?.setPalette(palette);
  }, [game, palette]);

  const { auto: playing, paused, over } = status ?? {};
  const buttons = useMemo(
    () =>
      game
        ? buttonsFor(game, Boolean(playing), Boolean(paused), Boolean(over))
        : [],
    [game, playing, paused, over],
  );
  useLayoutEffect(() => {
    if (typeof controls === "function") controls(buttons);
    const board = canvas.current;
    if (controls !== true || !board) return;
    const keyDown = (event: KeyboardEvent) => {
      if (event.ctrlKey || event.metaKey || event.altKey || event.isComposing)
        return;
      const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
      const button = buttons.find(({ keys }) => keys.includes(key));
      if (!button) return;
      event.preventDefault();
      if (!event.repeat && !button.disabled) button.run();
    };
    board.addEventListener("keydown", keyDown);
    return () => board.removeEventListener("keydown", keyDown);
  }, [controls, buttons]);

  const size = maxBoardHeight
    ? `calc((${maxBoardHeight}) * ${width / height})`
    : undefined;
  const label = status ? statusLabel(status) : "Loading…";
  return (
    <div
      {...stylex.props(styles.panel)}
      style={{
        maxWidth: size && `max(17em, ${size})`,
        backgroundColor: colors.background,
        color: colors.accent,
      }}
    >
      <div {...stylex.props(styles.status)}>
        <span {...stylex.props(styles.mode)}>
          {failed ? "Could not start Snake" : label}
        </span>
        {status && (
          <>
            <span>{status.speed}×</span>
            <span style={{ color: colors.text }}>Score {status.score}</span>
          </>
        )}
      </div>
      <canvas
        ref={canvas}
        role={controls === true ? "application" : undefined}
        aria-label={`Snake, ${width} by ${height}`}
        tabIndex={controls === true ? 0 : undefined}
        {...stylex.props(styles.board)}
        style={{
          aspectRatio: `${width} / ${height}`,
          maxWidth: size,
          outlineColor: colors.border,
        }}
      />
      {controls === true && (
        <div {...stylex.props(styles.actions)}>
          {buttons.map(({ label, description, keys, run, disabled }) => (
            <button
              type="button"
              key={keys[0]}
              disabled={disabled}
              aria-label={description}
              title={keys.join(" / ")}
              onClick={() => {
                run();
                canvas.current?.focus({ preventScroll: true });
              }}
              {...stylex.props(
                styles.button(colors.hover),
                label.length > 1 && styles.action,
              )}
            >
              {label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};
