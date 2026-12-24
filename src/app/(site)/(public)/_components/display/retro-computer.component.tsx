"use client";
import * as stylex from "@stylexjs/stylex";
import { useAtom } from "jotai";
import dynamic from "next/dynamic";
import { Activity, useId, useState } from "react";

import { media, shape, space } from "#site/design/tokens/layout.stylex";
import { motionToken } from "#site/design/tokens/motion.stylex";
import { font } from "#site/design/tokens/typography.stylex";

import { foundation } from "../../_design/foundation.style";
import { deskMedia } from "../../_design/layout.stylex";
import { displayMaterial, objectShadow } from "../../_design/materials.stylex";
import { DeskClock } from "./desk-clock.component";
import { displayPrograms } from "./display-content.const";
import type { DisplayProgram } from "./display-content.schema";
import { DisplayLoading } from "./display-loading.component";
import { DisplayProgramIcon } from "./display-program-icon.component";
import { DisplayTerminal } from "./display-terminal.component";
import { displayProgramAtom } from "./display.atom";

const scan = stylex.keyframes({
  "0%": { transform: "translateY(-10px)", opacity: 0 },
  "20%": { opacity: 0.1 },
  "100%": { transform: "translateY(300px)", opacity: 0 },
});
const enter = stylex.keyframes({
  from: { opacity: 0.35, transform: "translateY(3px)" },
  to: { opacity: 1, transform: "translateY(0)" },
});
const styles = stylex.create({
  root: {
    position: "relative",
    width: "100%",
    borderRadius: "10px",
    padding: "13px",
    backgroundColor: displayMaterial.casing,
    boxShadow: `inset 0 -4px 0 ${displayMaterial.casingShade}, ${objectShadow.lifted}`,
    transitionProperty: "transform",
    transitionDuration: { default: motionToken.slow, [media.reduce]: "0s" },
    transitionTimingFunction: motionToken.ease,
  },
  screen: {
    position: "relative",
    height: "clamp(200px, 30dvh, 280px)",
    borderRadius: "5px",
    paddingInline: space.md,
    paddingTop: space.md,
    paddingBottom: "54px",
    backgroundColor: displayMaterial.screen,
    backgroundImage: displayMaterial.scans,
    color: displayMaterial.phosphor,
    fontFamily: font.mono,
    fontSize: "14px",
    lineHeight: 1.65,
    boxShadow: "inset 0 3px 8px #15191180, inset 0 0 2px #000",
  },
  controls: {
    borderWidth: 0,
    padding: 0,
    margin: 0,
    minWidth: 0,
    position: "absolute",
    right: space.sm,
    bottom: space.xs,
    display: "flex",
    alignItems: "center",
    gap: space.xxs,
  },
  button: {
    display: "grid",
    placeItems: "center",
    width: shape.touch,
    minWidth: 0,
    height: shape.touch,
    fontFamily: font.mono,
    fontSize: font.tiny,
    padding: 0,
    borderWidth: 0,
    borderStyle: "solid",
    borderRadius: shape.small,
    backgroundColor: "transparent",
    color: displayMaterial.phosphor,
    opacity: { default: 0.7, ":hover": 1, ":disabled": 0.3 },
  },
  selected: {
    opacity: 1,
  },
  viewport: { position: "relative", height: "100%", overflow: "hidden" },
  panel: {
    height: "100%",
    overflowY: { default: "hidden", [deskMedia.wide]: "auto" },
    scrollbarWidth: "thin",
    paddingRight: "2px",
  },
  program: {
    height: "100%",
    animationName: { default: enter, [media.reduce]: "none" },
    animationDuration: "220ms",
  },
  guestbookProgram: { minHeight: { default: 0, [deskMedia.wide]: "220px" } },
  scan: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: "3px",
    backgroundColor: displayMaterial.phosphor,
    pointerEvents: "none",
    animationName: { default: scan, [media.reduce]: "none" },
    animationDuration: "280ms",
    animationTimingFunction: "linear",
    opacity: 0,
  },
});
const Stats = dynamic(
  () =>
    import("./display-stats.component").then((module) => module.DisplayStats),
  { loading: DisplayLoading },
);
const Guestbook = dynamic(
  () =>
    import("./display-guestbook.component").then(
      (module) => module.DisplayGuestbook,
    ),
  { loading: DisplayLoading },
);

export function RetroComputer({
  lines,
}: Readonly<{ lines: readonly string[] }>) {
  const [program, setProgram] = useAtom(displayProgramAtom);
  const panelId = useId();
  // Preserve in-flight submissions across switches without loading unopened programs.
  const [opened, setOpened] = useState<readonly DisplayProgram[]>([program]);
  if (!opened.includes(program)) setOpened([...opened, program]);
  const panels = {
    terminal: <DisplayTerminal lines={lines} />,
    stats: <Stats />,
    guestbook: <Guestbook />,
  };
  return (
    <section aria-label="Desk display" {...stylex.props(styles.root)}>
      <div {...stylex.props(styles.screen)}>
        <DeskClock />
        <div {...stylex.props(styles.viewport)}>
          <section
            id={panelId}
            aria-labelledby={`${panelId}-${program}`}
            {...stylex.props(styles.panel)}
          >
            {opened.map((id) => (
              <Activity key={id} mode={id === program ? "visible" : "hidden"}>
                <div
                  {...stylex.props(
                    styles.program,
                    id === "guestbook" && styles.guestbookProgram,
                  )}
                >
                  {panels[id]}
                </div>
              </Activity>
            ))}
          </section>
          <span
            key={program}
            aria-hidden="true"
            {...stylex.props(styles.scan)}
          />
        </div>
        <fieldset
          aria-label="Display programs"
          {...stylex.props(styles.controls)}
        >
          {displayPrograms.map((item) => (
            <button
              key={item.id}
              id={`${panelId}-${item.id}`}
              type="button"
              aria-label={item.label}
              title={item.label}
              aria-pressed={program === item.id}
              aria-controls={panelId}
              onClick={() => setProgram(item.id)}
              {...stylex.props(
                styles.button,
                program === item.id && styles.selected,
                foundation.focus,
              )}
            >
              <DisplayProgramIcon program={item.id} />
            </button>
          ))}
        </fieldset>
      </div>
    </section>
  );
}
