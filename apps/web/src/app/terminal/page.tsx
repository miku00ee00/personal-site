"use client";

import * as stylex from "@stylexjs/stylex";
import { useAtomValue } from "jotai";
import { useRouter } from "next/navigation";
import { useEffectEvent, useLayoutEffect, useRef, useState } from "react";

import { useRequiredContext } from "#hooks/required-context.hook";
import { onWindowEvent } from "#modules/browser";
import { parseTerminalHash } from "#modules/routes/terminal/location.helper";
import { AuthContext } from "#terminal/components/auth-context.const";
import { Prompt } from "#terminal/components/header/prompt.component";
import { deskAtom } from "#terminal/components/navigation/navigation.atom";
import { useTerminalNavigation } from "#terminal/components/navigation/navigation.hook";
import { common } from "#terminal/design/common.style";
import { ansi } from "#terminal/design/tokens/terminal.stylex";

const styles = stylex.create({
  console: {
    display: "flex",
    flexDirection: "column",
    alignItems: "start",
    overflow: "hidden",
    cursor: "pointer",
    textAlign: "left",
    lineHeight: 1.48,
    minHeight: 0,
    gridRowStart: 1,
    gridRowEnd: -1,
    whiteSpace: "pre",
    color: ansi.text,
  },
  log: { flex: "none" },
  brand: { color: ansi.cyan, marginTop: "0.5em" },
});

const kernel = [
  "[    0.000000] Booting NestOS",
  "[    0.012438] Initializing virtual filesystem",
  "[    0.038291] Mounting root filesystem",
  "[    0.062841] Console: colour VGA+ 80x25",
  "[    0.094283] Initializing input devices",
  "[    0.128402] Starting system services",
];
const services = [
  "Mounted /home.",
  "Mounted /posts.",
  "Mounted /thoughts.",
  "Started Audio Service.",
  "Started Desk Lamp Service.",
  "Reached target Multi-User System.",
];
const bootLines = kernel.length + services.length;
const timing = [
  0, 48, 86, 118, 153, 200, 280, 350, 440, 658, 715, 835, 1030, 1210, 1450,
  1740,
];

const Startup = () => {
  const authenticated = useRequiredContext(AuthContext);
  const terminal = useTerminalNavigation();
  const finish = () => terminal.tree([]);
  const log = useRef<HTMLButtonElement>(null);
  const [step, setStep] = useState(0);
  const done = useEffectEvent(finish);
  useLayoutEffect(() => {
    const skip = (event: KeyboardEvent) => {
      if (event.metaKey || event.altKey || event.ctrlKey) return;
      event.preventDefault();
      done();
    };
    const offKeydown = onWindowEvent("keydown", skip);
    const timers = timing.map((delay, i) =>
      setTimeout(() => {
        if (i === timing.length - 1) done();
        else setStep(i + 1);
      }, delay),
    );
    return () => {
      timers.forEach(clearTimeout);
      offKeydown();
    };
  }, []);
  useLayoutEffect(() => {
    if (log.current) log.current.scrollTop = log.current.scrollHeight;
  }, [step]);
  return (
    <button
      type="button"
      ref={log}
      aria-label="Skip NestOS startup"
      onClick={finish}
      {...stylex.props(styles.console)}
    >
      {kernel.slice(0, step).map((line) => (
        <span key={line} {...stylex.props(styles.log, common.dim)}>
          {line}
        </span>
      ))}
      {services.slice(0, Math.max(0, step - kernel.length)).map((line) => (
        <span key={line} {...stylex.props(styles.log)}>
          [ <b {...stylex.props(common.green)}> OK </b> ] {line}
        </span>
      ))}
      {step >= bootLines + 1 && (
        <b {...stylex.props(styles.log, styles.brand)}>Welcome to NestOS.</b>
      )}
      {step >= bootLines + 2 && (
        <span {...stylex.props(styles.log)}>
          nest login:{" "}
          {authenticated
            ? "admin (session restored)"
            : "guest (automatic login)"}
        </span>
      )}
      {step >= bootLines + 3 && (
        <span {...stylex.props(styles.log)}>
          <Prompt authenticated={authenticated} />
          tree
        </span>
      )}
    </button>
  );
};

export default function Page() {
  const { bfcacheId } = useRouter();
  const desk = useAtomValue(deskAtom);
  // Wait for the desk to wake, then skip boot for bookmarked programs.
  if (desk === null || (desk && parseTerminalHash(desk.hash).program))
    return null;
  return <Startup key={bfcacheId} />;
}
