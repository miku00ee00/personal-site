import * as stylex from "@stylexjs/stylex";
import { Power, RotateCcw } from "lucide-react";
import { useEffect, useLayoutEffect, useState, type RefObject } from "react";

import { ROUTES } from "#lib/shared/routes/routes.const";
import { Magnetic } from "#site/components/ui/magnetic.component";
import { media } from "#site/design/tokens/layout.stylex";
import { motionToken } from "#site/design/tokens/motion.stylex";
import { font } from "#site/design/tokens/typography.stylex";

import { displayMaterial } from "../../_design/materials.stylex";
import { birdWakeMs, NestBird } from "./nest-bird.component";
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
    animationName: { default: reveal, [media.reduce]: "none" },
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
    animationName: { default: sweep, [media.reduce]: "none" },
    animationDuration: "260ms",
    animationTimingFunction: "ease-out",
    pointerEvents: "none",
  },
});

type SessionProps = Readonly<{
  frame: RefObject<HTMLIFrameElement | null>;
  hash: string;
  enlarged: boolean;
  toggle: () => void;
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

const Session = ({ frame, hash, enlarged, toggle }: SessionProps) => {
  const [attempt, setAttempt] = useState(0);
  const [status, setStatus] = useState<
    "starting" | "entering" | "ready" | "failed"
  >("starting");
  const [awake, setAwake] = useState(false);
  useLayoutEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setAwake(true);
      return;
    }
    const timer = setTimeout(() => setAwake(true), birdWakeMs);
    return () => clearTimeout(timer);
  }, [attempt]);
  const entering = awake && status === "entering";
  const ready = entering || status === "ready";
  useTerminalFrame(frame, hash, enlarged, toggle, ready, (success) => {
    if (!success) setStatus("failed");
    else if (!ready)
      setStatus(
        matchMedia("(prefers-reduced-motion: reduce)").matches
          ? "ready"
          : "entering",
      );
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
      target?.getClientRects().length &&
      (enlarged || document.activeElement === document.body)
    )
      target.focus({ preventScroll: true });
  }, [ready, frame, enlarged]);

  return (
    <>
      <iframe
        key={attempt}
        ref={frame}
        title="Nest terminal"
        src={`${ROUTES.TERMINAL}?embed=1`}
        aria-hidden={!ready}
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
    </>
  );
};

export const TerminalScreen = ({
  powered,
  powerOn,
  ...session
}: SessionProps & Readonly<{ powered: boolean; powerOn: () => void }>) =>
  powered ? <Session {...session} /> : <Standby start={powerOn} />;
