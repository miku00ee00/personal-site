import * as stylex from "@stylexjs/stylex";
import { Power, RotateCcw } from "lucide-react";
import { useEffect, useLayoutEffect, useState, type RefObject } from "react";

import { getWindow } from "#modules/browser";
import { ROUTES } from "#modules/routes/routes.const";
import { Magnetic } from "#site/components/ui/magnetic.component";
import { birdWakeMs, NestBird } from "#site/components/ui/nest-bird.component";
import { motionToken } from "#site/design/tokens/motion.stylex";
import { font } from "#site/design/tokens/typography.stylex";

import { displayMaterial } from "../../_design/materials.stylex";
import { BirdEnding } from "../bird-ending/bird-ending.component";
import { useTerminalFrame } from "./terminal-frame.hook";

const sweep = stylex.keyframes({
  from: { transform: "scaleX(0.06)", opacity: 0 },
  "25%": { transform: "scaleX(0.94)", opacity: 0.85 },
  to: { transform: "scaleX(1)", opacity: 0 },
});

const reveal = stylex.keyframes({
  from: { clipPath: "inset(50% 25%)", opacity: 0 },
  "25%": { clipPath: "inset(49% 2%)", opacity: 0.5 },
  to: { clipPath: "inset(0% 0%)", opacity: 1 },
});

const styles = stylex.create({
  standby: {
    position: "absolute",
    inset: 0,
    width: "100%",
    height: "100%",
    containerType: "size",
    display: "flex",
    justifyContent: "center",
    color: {
      default: "#bdd3ae",
      ":hover": "#e2f5d5",
      ":focus-visible": "#e2f5d5",
    },
    backgroundColor: "#101813",
    backgroundImage:
      "repeating-linear-gradient(0deg, transparent 0px, transparent 2px, #00000014 2px, #00000014 3px), radial-gradient(ellipse at 50% 44%, #273a30 0%, #19251f 55%, #111915 100%)",
    boxShadow: "inset 0 0 24px #0207058a, inset 0 1px 3px #0009",
    outlineColor: "#aace9e",
    outlineOffset: -5,
    fontFamily: font.mono,
    fontSize: 14,
    transitionProperty: "color",
    transitionDuration: motionToken.fast,
  },
  starting: { cursor: "progress" },
  prompt: {
    display: "flex",
    flexDirection: "column",
    justifyContent: "center",
    alignItems: "center",
    height: "100cqh",
    gap: 15,
  },
  label: {
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    gap: "0.8ch",
    lineHeight: 1.5,
  },
  frame: {
    display: "block",
    width: "100%",
    height: "100%",
    borderWidth: 0,
    backgroundColor: displayMaterial.screen,
    visibility: "hidden",
  },
  online: { visibility: "visible" },
  enter: {
    animationName: reveal,
    animationDuration: "420ms",
    animationTimingFunction: "cubic-bezier(.24,.7,.28,1)",
    animationFillMode: "backwards",
  },
  beam: {
    position: "absolute",
    left: 0,
    top: "50%",
    height: 2,
    width: "100%",
    borderRadius: 2,
    opacity: 0,
    backgroundColor: "#cee9b1",
    boxShadow: "0 0 8px #a7fc85",
    animationName: sweep,
    animationDuration: "260ms",
    animationTimingFunction: "ease-out",
    pointerEvents: "none",
  },
});

type SessionProps = Readonly<{
  frame: RefObject<HTMLIFrameElement | null>;
  hash: string | undefined;
  enlarged: boolean;
  toggle: () => void;
  powerOff: () => void;
}>;

const Standby = ({
  start,
  failed = false,
}: Readonly<{ start?: () => void; failed?: boolean }>) => {
  const action = failed ? "Retry terminal" : "Start terminal";
  const prompt = (
    <span {...stylex.props(styles.prompt)}>
      <NestBird awake={!start} />
      <span {...stylex.props(styles.label)}>
        {start && (failed ? <RotateCcw size={14} /> : <Power size={15} />)}
        {start ? action : "Starting NestOS…"}
      </span>
    </span>
  );
  return (
    <button
      type="button"
      {...stylex.props(styles.standby, !start && styles.starting)}
      aria-label={start ? action : "Starting terminal"}
      aria-disabled={!start}
      onClick={start}
    >
      {start ? <Magnetic compact>{prompt}</Magnetic> : prompt}
    </button>
  );
};

const Session = ({ frame, hash, enlarged, toggle, powerOff }: SessionProps) => {
  const [attempt, setAttempt] = useState(0);
  const [status, setStatus] = useState<
    "starting" | "entering" | "ready" | "stopping" | "failed"
  >("starting");
  const [awake, setAwake] = useState(false);
  const [ending, setEnding] = useState(false);
  // Activity keeps the desk alive on Back. Do not replay a consumed victory.
  useLayoutEffect(() => () => setEnding(false), []);
  useLayoutEffect(() => {
    const timer = setTimeout(() => setAwake(true), birdWakeMs);
    return () => clearTimeout(timer);
  }, [attempt]);
  const entering = awake && status === "entering";
  const ready = entering || status === "ready" || status === "stopping";
  useTerminalFrame(frame, hash, enlarged, ready, {
    toggle,
    onBirdWin: () => {
      if (status !== "stopping" && frame.current?.closest("[data-desk-scene]"))
        setEnding(true);
    },
    onReady: () => {
      if (!ready) setStatus("entering");
    },
    shutdown: () => {
      const screen = frame.current;
      if (!screen || status === "stopping") return;
      if (getWindow().matchMedia("(prefers-reduced-motion: reduce)").matches)
        return powerOff();
      setStatus("stopping");
      const collapse = screen.animate(
        [
          { clipPath: "inset(0)", filter: "brightness(1)" },
          {
            clipPath: "inset(49.5% 2%)",
            filter: "brightness(3)",
            offset: 0.65,
          },
          { clipPath: "inset(50% 50%)", filter: "brightness(0)" },
        ],
        { duration: 260, easing: "ease-in", fill: "forwards" },
      );
      collapse.onfinish = powerOff;
    },
  });

  useEffect(() => {
    if (status !== "starting") return;
    // Browsers may fire iframe load even for a failed request. Wait for the app handshake.
    const timeout = setTimeout(() => setStatus("failed"), 12000);
    return () => clearTimeout(timeout);
  }, [status]);

  useLayoutEffect(() => {
    const target = frame.current;
    if (
      ready &&
      !ending &&
      target?.getClientRects().length &&
      (enlarged ||
        target.ownerDocument.activeElement === target.ownerDocument.body)
    )
      target.focus({ preventScroll: true });
  }, [ready, frame, enlarged, ending]);

  return (
    <>
      <iframe
        key={attempt}
        ref={frame}
        title="Nest terminal"
        src={`${ROUTES.TERMINAL}?embed=1`}
        aria-hidden={!ready}
        inert={status === "stopping"}
        onAnimationEnd={() => {
          if (entering) setStatus("ready");
        }}
        {...stylex.props(
          styles.frame,
          ready && styles.online,
          entering && styles.enter,
        )}
      />
      {!ready && status !== "failed" && <Standby />}
      {status === "failed" && (
        <Standby
          failed
          start={() => {
            setAwake(false);
            setAttempt((n) => n + 1);
            setStatus("starting");
          }}
        />
      )}
      {entering && <span aria-hidden {...stylex.props(styles.beam)} />}
      {ending && <BirdEnding frame={frame} cancel={() => setEnding(false)} />}
    </>
  );
};

export const TerminalScreen = ({
  powered,
  powerOn,
  ...session
}: SessionProps & Readonly<{ powered: boolean; powerOn: () => void }>) =>
  powered ? <Session {...session} /> : <Standby start={powerOn} />;
