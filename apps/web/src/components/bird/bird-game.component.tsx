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

import { createBirdGame, type BirdController } from "./bird-game.browser";
import { defaults, type BirdOptions } from "./options.helper";
import { defaultPalette, type BirdPalette } from "./palette.const";
import type { BirdStatus } from "./player.helper";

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
    fontSize: "min(1em, 5cqw)",
    whiteSpace: "nowrap",
  },
  title: { fontWeight: 700, marginInlineEnd: "auto" },
  board: {
    display: "block",
    width: "100%",
    imageRendering: "pixelated",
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

type Props = BirdOptions & {
  palette?: BirdPalette;
  controls?: boolean | ((buttons: Control[]) => void);
  focusOnMount?: boolean;
  maxBoardHeight?: string;
  onWin?: () => void;
  onError?: (error: unknown) => void;
};

const directions = [
  ["Left", "←", "a"],
  ["Up", "↑", "w"],
  ["Down", "↓", "s"],
  ["Right", "→", "d"],
] as const;

const buttonsFor = (
  game: BirdController,
  auto: boolean,
  paused: boolean,
  over: boolean,
): Control[] => {
  const controls: Control[] = [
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
    ...directions.map(([direction, label, key]) => ({
      label,
      description: direction,
      keys: [`Arrow${direction}`, key],
      disabled: auto || over,
      run: () => game.turn(direction),
    })),
    ...controls.map((button) => ({ ...button, disabled: over })),
    { label: "Reset", keys: ["r"], run: game.reset },
  ];
};

const statusLabel = ({ paused, over, won }: BirdStatus) => {
  if (over) return won ? "You win" : "Game over";
  if (paused) return "Paused";
  return "Hungry Bird";
};

// Only a change in board dimensions needs a fresh Wasm game.
export const BirdGame = (props: Props) => {
  const { width = defaults.width, height = defaults.height } = props;
  return (
    <BirdSession
      key={`${width}x${height}`}
      {...props}
      width={width}
      height={height}
    />
  );
};

const BirdSession = ({
  width,
  height,
  auto = defaults.auto,
  speed = defaults.speed,
  palette,
  controls = true,
  focusOnMount = false,
  maxBoardHeight,
  onWin,
  onError,
}: Props & { width: number; height: number }) => {
  const colors = { ...defaultPalette, ...palette };
  const initialOptions = useEffectEvent(() => ({ auto, speed, palette }));
  const canvas = useRef<HTMLCanvasElement>(null);
  const [game, setGame] = useState<BirdController>();
  const [status, setStatus] = useState<BirdStatus>();
  const [failed, setFailed] = useState(false);
  const reportError = useEffectEvent((error: unknown) => onError?.(error));
  const reportWin = useEffectEvent(() => onWin?.());

  useEffect(() => {
    if (focusOnMount) canvas.current?.focus({ preventScroll: true });
  }, [focusOnMount]);

  useEffect(() => {
    if (!canvas.current) return;
    const abort = new AbortController();
    const { signal } = abort;
    void createBirdGame(canvas.current, {
      width,
      height,
      ...initialOptions(),
      signal,
      onChange: setStatus,
      onWin: reportWin,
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
  }, [width, height]);

  useEffect(() => {
    game?.setAuto(auto);
  }, [game, auto]);

  useEffect(() => {
    game?.setSpeed(speed);
  }, [game, speed]);

  useEffect(() => {
    game?.setPalette(palette);
  }, [game, palette]);

  const { auto: isAuto, paused, over } = status ?? {};
  const buttons = useMemo(
    () =>
      game
        ? buttonsFor(game, Boolean(isAuto), Boolean(paused), Boolean(over))
        : [],
    [game, isAuto, paused, over],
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
        <span {...stylex.props(styles.title)}>
          {failed ? "Could not start Hungry Bird" : label}
        </span>
        {status && (
          <>
            <span>
              {status.auto && "Auto "}
              {status.speed}×
            </span>
            <span style={{ color: colors.text }}>Score {status.score}</span>
          </>
        )}
      </div>
      <canvas
        ref={canvas}
        role={controls === true ? "application" : undefined}
        aria-label={`Hungry Bird, ${width} by ${height}`}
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
              onPointerDown={(event) => {
                if (disabled) event.preventDefault();
              }}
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
