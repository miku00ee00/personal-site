import * as stylex from "@stylexjs/stylex";
import { useEffectEvent, useLayoutEffect, useRef, useState } from "react";

import { common } from "#terminal/design/common.style";
import { ansi } from "#terminal/design/tokens/terminal.stylex";

import { Prompt } from "../shell/prompt.component";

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
  "Started Guestbook Service.",
  "Started Audio Service.",
  "Started Desk Lamp Service.",
  "Reached target Multi-User System.",
];
const timing = [
  0, 48, 86, 118, 153, 200, 280, 350, 440, 566, 658, 715, 835, 1030, 1210, 1450,
  1740,
];

export const Boot = ({
  admin,
  finish,
}: Readonly<{ admin: boolean; finish: () => void }>) => {
  const log = useRef<HTMLButtonElement>(null);
  const [step, setStep] = useState(0);
  const done = useEffectEvent(finish);
  useLayoutEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      done();
      return;
    }
    const skip = (event: KeyboardEvent) => {
      if (event.metaKey || event.altKey || event.ctrlKey) return;
      event.preventDefault();
      done();
    };
    window.addEventListener("keydown", skip);
    const timers = timing.map((delay, i) =>
      setTimeout(() => {
        if (i === timing.length - 1) done();
        else setStep(i + 1);
      }, delay),
    );
    return () => {
      timers.forEach(clearTimeout);
      window.removeEventListener("keydown", skip);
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
      {step >= 14 && (
        <b {...stylex.props(styles.log, styles.brand)}>Welcome to NestOS.</b>
      )}
      {step >= 15 && (
        <span {...stylex.props(styles.log)}>
          nest login:{" "}
          {admin ? "admin (session restored)" : "guest (automatic login)"}
        </span>
      )}
      {step >= 16 && (
        <span {...stylex.props(styles.log)}>
          <Prompt admin={admin} />
          tree -F /
        </span>
      )}
    </button>
  );
};
