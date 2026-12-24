"use client";
import * as stylex from "@stylexjs/stylex";
import { X } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";

import type { IntroConfig } from "#lib/shared/desk/desk-configuration.schema";
import { color } from "#site/design/tokens/color.stylex";
import { shape, space } from "#site/design/tokens/layout.stylex";
import { font } from "#site/design/tokens/typography.stylex";

import { foundation } from "../../_design/foundation.style";
import { deskMedia } from "../../_design/layout.stylex";
import { objectShadow } from "../../_design/materials.stylex";
import { Intro } from "./intro.component";
import { desk } from "./reading-desk.style";

const styles = stylex.create({
  root: {
    height: "100%",
    containerType: "inline-size",
    containerName: "desk",
    display: { default: "grid", [deskMedia.wide]: "none" },
    alignItems: "safe center",
    justifyItems: "center",
    paddingInline: space.md,
    paddingBlock: "clamp(8px,3dvh,32px)",
    overflow: "clip",
    gridTemplateRows: "minmax(0, 1fr)",
  },
  card: {
    maxHeight: "100%",
    minHeight: 0,
    display: "flex",
    flexDirection: "column",
    width: "min(100%, 540px)",
    textAlign: "center",
    paddingBottom: {
      default: "clamp(0px, 4dvh, 40px)",
      [deskMedia.narrowShort]: 0,
    },
  },
  withLamp: {
    paddingTop: { default: "120px", [deskMedia.narrowShort]: "64px" },
  },
  preview: { position: "relative", minHeight: 0, overflow: "clip" },
  concealed: { visibility: "hidden" },
  fallbackTitle: {
    position: "absolute",
    top: "50%",
    transform: "translateY(-50%)",
    width: "100%",
    whiteSpace: "nowrap",
    textOverflow: "ellipsis",
    overflow: "hidden",
  },
  actions: { flexShrink: 0 },
  summary: {
    maxHeight: "round(down, clamp(0px, calc(100dvh - 480px), 11em), 1lh)",
    overflow: "hidden",
  },
  action: {
    minHeight: shape.touch,
    paddingInline: space.sm,
    fontFamily: font.mono,
    fontSize: font.small,
    color: { default: color.secondary, ":hover": color.accent },
    backgroundColor: "transparent",
    borderWidth: 0,
    textDecorationLine: "underline",
    textUnderlineOffset: "4px",
  },
  dialog: {
    width: "min(480px, calc(100% - 32px))",
    maxHeight: "calc(100dvh - 32px)",
    overflowY: "auto",
    overscrollBehavior: "contain",
    color: color.text,
    backgroundColor: color.surface,
    borderWidth: "1px",
    borderStyle: "solid",
    borderColor: color.line,
    borderRadius: shape.panel,
    padding: space.lg,
    margin: "auto",
    boxShadow: objectShadow.lifted,
    "::backdrop": { backgroundColor: color.overlay },
  },
  head: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: space.md,
    marginBottom: space.sm,
  },
  heading: {
    fontFamily: font.display,
    fontSize: font.heading,
    fontWeight: font.regular,
  },
  close: {
    width: shape.touch,
    height: shape.touch,
    borderWidth: 0,
    display: "grid",
    placeItems: "center",
    backgroundColor: "transparent",
    color: "inherit",
  },
  prose: { lineHeight: 1.7, whiteSpace: "pre-wrap", overflowWrap: "anywhere" },
});
export function CompactHome({
  config,
  hasLamp,
  terminalAction,
}: Readonly<{
  config?: IntroConfig;
  hasLamp: boolean;
  terminalAction: ReactNode;
}>) {
  const dialog = useRef<HTMLDialogElement>(null);
  const preview = useRef<HTMLDivElement>(null);
  const introduction = useRef<HTMLDivElement>(null);
  const [condensed, setCondensed] = useState(false);
  const body = useRef<HTMLParagraphElement>(null);
  const [aboutOpen, setAboutOpen] = useState(false);
  const [truncated, setTruncated] = useState(false);
  useEffect(() => {
    const text = body.current;
    const slot = preview.current;
    const content = introduction.current;
    if (!text || !slot || !content) return;
    const measure = () => {
      setTruncated(text.scrollHeight > text.clientHeight + 1);
      setCondensed(content.offsetHeight > slot.clientHeight + 1);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(text);
    observer.observe(slot);
    observer.observe(content);
    return () => observer.disconnect();
  }, [config?.introduction]);
  useEffect(() => {
    if (!aboutOpen) return;
    const element = dialog.current;
    element?.showModal();
    return () => element?.close();
  }, [aboutOpen]);
  return (
    <div {...stylex.props(styles.root, hasLamp && styles.withLamp)}>
      <div {...stylex.props(styles.card)}>
        <div ref={preview} {...stylex.props(styles.preview)}>
          {condensed && config && (
            <h1
              tabIndex={-1}
              {...stylex.props(desk.title, styles.fallbackTitle)}
            >
              {config.name}
            </h1>
          )}
          <div
            ref={introduction}
            inert={condensed}
            {...stylex.props(condensed && styles.concealed)}
          >
            {config && (
              <Intro
                config={config}
                description={
                  <p ref={body} {...stylex.props(desk.body, styles.summary)}>
                    {config.introduction}
                  </p>
                }
              />
            )}
          </div>
        </div>
        <div {...stylex.props(styles.actions)}>
          {(truncated || condensed) && (
            <button
              type="button"
              {...stylex.props(styles.action, foundation.focus)}
              onClick={() => setAboutOpen(true)}
            >
              About
            </button>
          )}
          {terminalAction}
        </div>
      </div>
      {aboutOpen && (
        <dialog
          ref={dialog}
          aria-labelledby="compact-panel-title"
          onClose={() => setAboutOpen(false)}
          {...stylex.props(styles.dialog)}
        >
          <div {...stylex.props(styles.head)}>
            <h2 id="compact-panel-title" {...stylex.props(styles.heading)}>
              About
            </h2>
            <button
              type="button"
              aria-label="Close"
              onClick={() => dialog.current?.close()}
              {...stylex.props(styles.close, foundation.focus)}
            >
              <X size={18} />
            </button>
          </div>
          {condensed && config ? (
            <Intro config={config} />
          ) : (
            <p {...stylex.props(styles.prose)}>{config?.introduction}</p>
          )}
        </dialog>
      )}
    </div>
  );
}
