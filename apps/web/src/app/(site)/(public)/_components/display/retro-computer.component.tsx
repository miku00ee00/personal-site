"use client";
import * as stylex from "@stylexjs/stylex";
import { useAtom } from "jotai";
import { useLayoutEffect, useRef, useState } from "react";

import { getWindow } from "#modules/browser";
import {
  rootLocation,
  terminalHash,
} from "#modules/routes/terminal/location.helper";
import { lockScrolling } from "#site/browser/scroll-lock.browser";
import { font } from "#site/design/tokens/typography.stylex";

import { displayMaterial, objectShadow } from "../../_design/materials.stylex";
import { useWideDesk } from "../../_hooks/wide-desk.hook";
import { DeskReader } from "./desk-reader.component";
import { navigateTerminal } from "./terminal-location.browser";
import { useTerminalLocation } from "./terminal-location.hook";
import { terminalPanelOpenAtom } from "./terminal-panel.atom";
import { TerminalScreen } from "./terminal-screen.component";

const inset = 13;
const corner = 10;
const styles = stylex.create({
  slot: { height: "calc(clamp(214px,30dvh,280px) + 26px)", width: "100%" },
  compact: { height: 0, width: 0 },
  dialog: {
    position: "relative",
    margin: 0,
    padding: 0,
    width: "100%",
    height: "100%",
    maxWidth: "none",
    maxHeight: "none",
    borderWidth: 0,
    overflow: "visible",
    backgroundColor: "transparent",
    "::backdrop": { backgroundColor: "transparent" },
  },
  overlay: {
    overflow: "clip",
    position: "fixed",
    insetInline: 0,
    insetBlock: 0,
    display: "grid",
    placeItems: "center",
    backgroundColor: "#10181177",
    backdropFilter: "blur(5px)",
    height: "100dvh",
  },
  case: {
    position: "relative",
    width: "100%",
    height: "100%",
    padding: inset,
    borderRadius: corner,
    color: "#dedede",
    backgroundColor: displayMaterial.casing,
    "--desk-shadow": `inset 0 -4px 0 ${displayMaterial.casingShade}, ${objectShadow.lifted}`,
    boxShadow: "var(--desk-shadow)",
    fontFamily: font.mono,
    textAlign: "left",
  },
  expanded: {
    width: "min(1080px,96vw)",
    height: "min(750px,90dvh)",
    padding: "clamp(6px,1.4vw,18px)",
    borderRadius: 14,
    boxShadow: `inset 0 -5px 0 ${displayMaterial.casingShade}, 0 30px 100px #080e0a80`,
  },
  screen: {
    position: "relative",
    colorScheme: "dark",
    height: "100%",
    borderRadius: 5,
    overflow: "clip",
    backgroundColor: displayMaterial.screen,
  },
});

const geometry = (shell: HTMLElement) => {
  const style = getComputedStyle(shell);
  return {
    width: style.width,
    height: style.height,
    transform: style.transform,
    padding: style.padding,
    borderRadius: style.borderRadius,
    boxShadow: style.boxShadow,
    opacity: style.opacity,
  };
};

export const RetroComputer = ({ onDesk = false }: { onDesk?: boolean }) => {
  const [powered, setPowered] = useState(false);
  const [panelOpen, setPanelOpen] = useAtom(terminalPanelOpenAtom);
  const wideDesk = useWideDesk();
  const wide = onDesk && wideDesk;
  const location = useTerminalLocation();
  const current = onDesk ? location : rootLocation;
  const { zoom, program } = current;
  const linked = zoom || Boolean(program) || (wide !== false && powered);
  const enlarged = panelOpen || zoom || (wide === false && Boolean(program));
  const [present, setPresent] = useState(false);
  const lifted = enlarged || present;
  const slot = useRef<HTMLDivElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const casing = useRef<HTMLDivElement>(null);
  const motion = useRef<Animation[]>([]);
  const toggle = () => {
    if (panelOpen) setPanelOpen(false);
    else if (!lifted) navigateTerminal({ zoom: true });
    else if (enlarged) navigateTerminal(wide ? { zoom: false } : rootLocation);
  };

  const frame = useRef<HTMLIFrameElement>(null);

  useLayoutEffect(() => {
    if (enlarged) setPresent(true);
  }, [enlarged]);

  useLayoutEffect(() => {
    const box = dialog.current;
    if (!lifted || !box) return;
    const source = slot.current;
    const screen = frame.current;
    const { activeElement: opener, body } = box.ownerDocument;
    const unlock = lockScrolling(body);
    // Keep the iframe mounted while the dialog moves between the desk and the top layer.
    box.close();
    box.showModal();
    screen?.focus({ preventScroll: true });
    return () => {
      for (const animation of motion.current) animation.cancel();
      motion.current = [];
      box.close();
      box.open = true;
      if (opener instanceof HTMLElement && opener.isConnected)
        opener.focus({ preventScroll: true });
      else if (source?.offsetWidth) screen?.focus({ preventScroll: true });
      unlock();
    };
  }, [lifted]);

  useLayoutEffect(() => {
    const box = dialog.current;
    const shell = casing.current;
    const source = slot.current;
    if (!lifted || !box || !shell || !source) return;
    const interrupted = motion.current.some(
      (animation) => animation.playState === "running",
    );
    const start = interrupted && geometry(shell);
    const backdrop = getComputedStyle(box);
    const shade = {
      backgroundColor: backdrop.backgroundColor,
      backdropFilter: backdrop.backdropFilter,
    };
    for (const animation of motion.current) animation.cancel();
    // Resize the viewport itself. Scaling the full layout would shrink the text
    // until the dialog leaves the top layer and snaps back to desk typography.
    const large = geometry(shell);
    const from = source.getBoundingClientRect();
    const to = shell.getBoundingClientRect();
    const x = from.left + from.width / 2 - to.left - to.width / 2;
    const y = from.top + from.height / 2 - to.top - to.height / 2;
    const small = !source.offsetWidth
      ? { ...large, transform: "translateY(24px)", opacity: 0 }
      : {
          width: `${source.offsetWidth}px`,
          height: `${source.offsetHeight}px`,
          padding: `${inset}px`,
          borderRadius: `${corner}px`,
          boxShadow: "var(--desk-shadow)",
          transform: `translate(${x}px,${y}px)`,
          opacity: 1,
        };
    const clear = { backgroundColor: "#10181100", backdropFilter: "blur(0px)" };
    const blurred = {
      backgroundColor: backdrop.backgroundColor,
      backdropFilter: backdrop.backdropFilter,
    };
    const duration = source.offsetWidth
      ? { open: 380, close: 300 }
      : { open: 260, close: 180 };
    const timing: KeyframeAnimationOptions = {
      duration: getWindow().matchMedia("(prefers-reduced-motion: reduce)")
        .matches
        ? 0
        : enlarged
          ? duration.open
          : duration.close,
      easing: "cubic-bezier(.22,.8,.25,1)",
      fill: enlarged ? "backwards" : "both",
    };
    const travel = shell.animate(
      [start || (enlarged ? small : large), enlarged ? large : small],
      timing,
    );
    const fade = box.animate(
      [
        interrupted ? shade : enlarged ? clear : blurred,
        enlarged ? blurred : clear,
      ],
      timing,
    );
    motion.current = [travel, fade];
    if (!enlarged) travel.onfinish = () => setPresent(false);
  }, [enlarged, lifted]);

  if (!onDesk && !lifted) return null;
  return (
    <div ref={slot} {...stylex.props(styles.slot, !wide && styles.compact)}>
      <dialog
        ref={dialog}
        open
        hidden={!wide && !lifted}
        onPointerDown={(event) => {
          if (event.target === event.currentTarget && enlarged) toggle();
          if (event.target === casing.current && !enlarged)
            frame.current?.focus({ preventScroll: true });
        }}
        aria-label="Desk terminal"
        onCancel={(event) => {
          event.preventDefault();
          if (enlarged) toggle();
        }}
        {...stylex.props(styles.dialog, lifted && styles.overlay)}
      >
        <div
          ref={casing}
          data-terminal-case=""
          {...stylex.props(styles.case, lifted && styles.expanded)}
        >
          <div {...stylex.props(styles.screen)}>
            <TerminalScreen
              powered={lifted || linked}
              powerOn={() => setPowered(true)}
              powerOff={() => {
                setPanelOpen(false);
                setPowered(false);
                if (linked) navigateTerminal(rootLocation, true);
              }}
              frame={frame}
              hash={linked ? terminalHash(current) : undefined}
              enlarged={lifted}
              toggle={toggle}
            />
          </div>
          {wide && <DeskReader enlarged={enlarged} />}
        </div>
      </dialog>
    </div>
  );
};
