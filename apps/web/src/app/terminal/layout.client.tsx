"use client";

import * as stylex from "@stylexjs/stylex";
import { useHydrateAtoms } from "jotai/react/utils";
import { useSearchParams } from "next/navigation";
import { useState, type ReactNode } from "react";
import { Toaster } from "sonner";

import { useTerminalFrame } from "#terminal/components/navigation/frame.hook";
import { deskAtom } from "#terminal/components/navigation/navigation.atom";
import { common } from "#terminal/design/common.style";

const enter = stylex.keyframes({
  from: { opacity: 0, transform: "translateY(5px)" },
  to: { opacity: 1, transform: "translateY(0)" },
});

const styles = stylex.create({
  enter: {
    animationName: enter,
    animationDuration: "300ms",
    animationTimingFunction: "ease-out",
  },
  workspace: {
    width: "100%",
    height: "100%",
    position: "relative",
    outlineStyle: "none",
    display: "grid",
    gridTemplateRows: "auto minmax(0,1fr)",
    gridTemplateColumns: "minmax(0,1fr)",
    // Keep text and insets continuous as the desk computer changes size.
    fontSize: "clamp(13px, min(10px + 0.8cqw, 9px + 1.25cqh), 19px)",
    "--line": "1.48em",
    "--block-inset": "clamp(6px,4cqh - 6px,30px)",
    paddingBlock: "var(--block-inset)",
    "--inset": "clamp(12px,2.3cqw,36px)",
    paddingInline: "var(--inset)",
  },
  toast: {
    justifyContent: "center",
    gap: "0.75ch",
    insetInline: 0,
    maxWidth: "92%",
    marginInline: "auto",
    paddingBlock: "3px",
    paddingInline: "1ch",
    overflowWrap: "anywhere",
    textAlign: "center",
  },
});

// Server actions send Sec-Fetch-Dest: empty. Keep playback alive until the document changes.
export const LayoutServices = ({
  children,
}: Readonly<{ children: ReactNode }>) => {
  const [services] = useState(children);
  return services;
};

export const LayoutViewport = ({
  framed,
  children,
}: Readonly<{
  framed: boolean;
  children: ReactNode;
}>) => {
  const params = useSearchParams();
  const [embedded] = useState(() => framed && params.get("embed") === "1");
  useHydrateAtoms([[deskAtom, embedded ? null : undefined]]);
  useTerminalFrame(embedded);
  return (
    <div {...stylex.props(styles.workspace, !embedded && styles.enter)}>
      {children}
      <Toaster
        position="bottom-center"
        theme="dark"
        duration={2200}
        visibleToasts={1}
        hotkey={[]}
        offset="12%"
        mobileOffset={{ left: 0, right: 0, bottom: "12%" }}
        style={{ fontFamily: "inherit" }}
        toastOptions={{
          unstyled: true,
          style: { width: "fit-content" },
          classNames: {
            toast: stylex.props(common.row, common.inverse, styles.toast)
              .className,
            icon: stylex.props(common.row).className,
          },
        }}
      />
    </div>
  );
};
