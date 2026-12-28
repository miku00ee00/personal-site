import * as stylex from "@stylexjs/stylex";
import { useRouter } from "next/navigation";
import { useEffect, useEffectEvent, useRef, type RefObject } from "react";

import { getWindow, onWindowEvent } from "#modules/browser";
import { NotFoundArt } from "#site/components/ui/not-found.component";
import { color } from "#site/design/tokens/color.stylex";
import { font } from "#site/design/tokens/typography.stylex";

import { deskWideQuery } from "../../_design/layout.stylex";
import { displayMaterial } from "../../_design/materials.stylex";
import { ViewportOverlay } from "../layout/viewport-overlay.component";

const message = "I'm still hungry...";

const blink = stylex.keyframes({
  "0%, 50%": { opacity: 1 },
  "51%, 100%": { opacity: 0 },
});

const styles = stylex.create({
  screen: {
    position: "absolute",
    inset: 0,
    containerType: "size",
    display: "grid",
    placeItems: "center",
    backgroundColor: displayMaterial.screen,
    color: "#ecf1dc",
    fontFamily: font.mono,
    backgroundImage:
      "repeating-linear-gradient(transparent 0 2px, #0002 2px 3px)",
  },
  prompt: {
    fontSize: "min(24px, 4.45cqw)",
    whiteSpace: "pre",
    width: "33ch",
    lineHeight: 1.5,
  },
  user: { color: "#afce90" },
  home: { color: "#86acfc" },
  speech: {
    display: "inline-block",
    width: 0,
    overflow: "hidden",
    verticalAlign: "bottom",
    whiteSpace: "pre",
  },
  cursor: {
    backgroundColor: "#e1ecc0",
    display: "inline-block",
    width: "0.7ch",
    height: "1em",
    verticalAlign: "-0.12em",
    animationName: {
      default: blink,
      "@media (prefers-reduced-motion: reduce)": "none",
    },
    animationDuration: "880ms",
    animationIterationCount: "infinite",
    animationTimingFunction: "steps(1)",
  },
  stage: {
    position: "fixed",
    inset: 0,
    width: "100%",
    height: "100dvh",
    maxWidth: "none",
    maxHeight: "none",
    borderWidth: 0,
    padding: 0,
    margin: 0,
    overflow: "clip",
    backgroundColor: "transparent",
    color: color.text,
    "::backdrop": { backgroundColor: "transparent" },
  },
  layer: { position: "absolute", inset: 0, width: "100%", height: "100%" },
  ending: { opacity: 0 },
  cancel: {
    outlineStyle: { default: "none", ":focus-visible": "none" },
    touchAction: "none",
    display: "flex",
    alignItems: "flex-end",
    justifyContent: "center",
    paddingBottom: "max(18px, env(safe-area-inset-bottom))",
  },
  hint: {
    backgroundColor: "#16211cde",
    color: "#f2f7ef",
    borderRadius: 20,
    fontFamily: font.mono,
    fontSize: 12,
    paddingBlock: 5,
    paddingInline: 12,
    "::before": {
      content: {
        default: '"Esc to cancel"',
        "@media (pointer: coarse)": '"Tap to cancel"',
      },
    },
  },
});

export const BirdEnding = ({
  frame,
  cancel,
}: {
  frame: RefObject<HTMLIFrameElement | null>;
  cancel: () => void;
}) => {
  const router = useRouter();
  const dialog = useRef<HTMLDialogElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const prompt = useRef<HTMLDivElement>(null);
  const art = useRef<HTMLDivElement>(null);
  const stop = useEffectEvent(cancel);

  useEffect(() => {
    const stage = dialog.current;
    const screen = frame.current;
    const drawing = canvas.current;
    const consoleScreen = prompt.current;
    const finale = art.current;
    if (!stage || !screen || !drawing || !finale || !consoleScreen) return;
    const abort = new AbortController();
    const { signal } = abort;
    const dismiss = () => stop();
    onWindowEvent("popstate", dismiss, { signal });
    // Mobile browser chrome and the keyboard can resize the viewport on focus.
    const width = getWindow().innerWidth;
    const resize = () => {
      if (
        getWindow().innerWidth !== width ||
        getWindow().matchMedia(deskWideQuery).matches
      )
        dismiss();
    };
    onWindowEvent("resize", resize, { signal });
    const play = async () => {
      const { playEnding } = await import("./ending.browser");
      signal.throwIfAborted();
      // Mount one modal after the player is ready. Reopening it loses the terminal's focus.
      stage.showModal();
      router.prefetch("/404");
      await playEnding(stage, screen, consoleScreen, drawing, finale, signal);
      if (!signal.aborted) router.push("/404");
    };
    void play().catch((error: unknown) => {
      if (signal.aborted) return;
      console.error("Could not play the Hungry Bird ending", error);
      stop();
    });
    return () => {
      abort.abort();
      stage.close();
    };
  }, [frame, router]);

  return (
    <>
      <div ref={prompt} aria-hidden {...stylex.props(styles.screen)}>
        <div {...stylex.props(styles.prompt)}>
          <b {...stylex.props(styles.user)}>bird@nest</b>:
          <b {...stylex.props(styles.home)}>~</b>
          {"$ "}
          <span data-speech="" {...stylex.props(styles.speech)}>
            {message}
          </span>
          <span {...stylex.props(styles.cursor)} />
        </div>
        <canvas {...stylex.props(styles.layer)} />
      </div>
      <ViewportOverlay>
        <dialog
          ref={dialog}
          aria-label="Hungry Bird victory"
          aria-describedby="hungry-bird-line"
          onCancel={(event) => {
            event.preventDefault();
            event.stopPropagation();
            cancel();
          }}
          {...stylex.props(styles.stage)}
        >
          <span id="hungry-bird-line" hidden>
            {message}
          </span>
          <div
            ref={art}
            aria-hidden
            {...stylex.props(styles.layer, styles.ending)}
          >
            <NotFoundArt />
          </div>
          <canvas aria-hidden ref={canvas} {...stylex.props(styles.layer)} />
          <button
            type="button"
            aria-label="Cancel animation"
            onClick={cancel}
            {...stylex.props(styles.layer, styles.cancel)}
          >
            <span {...stylex.props(styles.hint)} />
          </button>
        </dialog>
      </ViewportOverlay>
    </>
  );
};
