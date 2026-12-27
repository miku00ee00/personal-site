"use client";
import * as stylex from "@stylexjs/stylex";
import { useSetAtom } from "jotai";
import { SquareTerminal } from "lucide-react";

import { ROUTES } from "#modules/routes/routes.const";
import { Magnetic } from "#site/components/ui/magnetic.component";
import { color } from "#site/design/tokens/color.stylex";
import { media, shape, space } from "#site/design/tokens/layout.stylex";
import { motionToken } from "#site/design/tokens/motion.stylex";
import { font } from "#site/design/tokens/typography.stylex";

import { foundation } from "../../_design/foundation.style";
import { deskMedia } from "../../_design/layout.stylex";
import { objectMarker } from "../../_design/object-feedback.stylex";
import { terminalPanelOpenAtom } from "../display/terminal-panel.atom";
import type { useMenu } from "./menu.hook";
import { navigation } from "./navigation.const";
import { PublicLink } from "./public-link.component";
import { shell } from "./public-shell.style";

const styles = stylex.create({
  root: { display: "contents" },
  terminal: {
    gridColumn: "-3",
    gridRow: "1",
    borderWidth: 0,
    padding: 0,
    backgroundColor: "transparent",
    width: shape.touch,
    justifyContent: "center",
  },
  trigger: {
    gridColumn: "-4",
    gridRow: "1",
    justifySelf: "end",
    display: { default: "none", [media.tablet]: "inline-flex" },
    alignItems: "center",
    gap: space.xs,
    minHeight: shape.touch,
    padding: 0,
    borderWidth: 0,
    borderStyle: "solid",
    backgroundColor: "transparent",
    fontFamily: font.mono,
    fontSize: font.bodySize,
    color: {
      default: color.text,
      ":hover": color.accent,
      ":focus-visible": color.accent,
    },
  },
  marker: {
    width: "5px",
    height: "5px",
    backgroundColor: "currentColor",
    borderRadius: shape.round,
  },
  links: {
    display: "flex",
    gridColumn: { default: "-4", [media.tablet]: "1 / -3" },
    gridRow: { default: "1", [media.tablet]: "2" },
    justifySelf: "end",
    alignSelf: "stretch",
    minHeight: 0,
    flexDirection: { default: "row", [media.tablet]: "column" },
    alignItems: { default: "center", [media.tablet]: "flex-end" },
    gap: {
      default: space.md,
      [media.tablet]: space.xs,
      [deskMedia.wide]: space.xl,
    },
    visibility: { default: "visible", [media.tablet]: "hidden" },
    opacity: { default: 1, [media.tablet]: 0 },
    pointerEvents: { default: "auto", [media.tablet]: "none" },
    transform: {
      default: "none",
      [media.tablet]: "translateY(-6px)",
    },
    transitionProperty: "opacity, transform, visibility",
    transitionDuration: `${motionToken.normal}, ${motionToken.normal}, 0s`,
    transitionDelay: `0s, 0s, ${motionToken.normal}`,
    transitionTimingFunction: motionToken.ease,
  },
  panelOpen: { display: { default: "flex", [media.tablet]: "none" } },
  open: {
    visibility: "visible",
    opacity: 1,
    pointerEvents: "auto",
    transform: "none",
    transitionDelay: "70ms, 70ms, 0s",
  },
});
export function Nav({
  pathname,
  menu,
}: Readonly<{ pathname: string; menu: ReturnType<typeof useMenu> }>) {
  const setTerminalOpen = useSetAtom(terminalPanelOpenAtom);
  return (
    <>
      <div
        {...stylex.props(styles.root)}
        onPointerEnter={(event) => menu.enter("navigation", event)}
      >
        <button
          ref={menu.trigger}
          type="button"
          {...stylex.props(styles.trigger, foundation.focus)}
          aria-expanded={menu.open}
          aria-controls="public-navigation"
          onClick={(event) => menu.toggle("navigation", event)}
          onKeyDown={(event) => menu.keyDown("navigation", event)}
        >
          <Magnetic compact>
            <span {...stylex.props(styles.marker)} aria-hidden="true" />
            Menu
          </Magnetic>
        </button>
        <nav
          id="public-navigation"
          inert={menu.hidden}
          {...stylex.props(
            styles.links,
            (menu.musicOpen || menu.appearanceOpen) && styles.panelOpen,
            menu.open && styles.open,
          )}
          aria-label="Main navigation"
        >
          {navigation
            .filter((item) => item.href !== ROUTES.HOME)
            .map(({ href, label }) => {
              const current =
                pathname === href || pathname.startsWith(`${href}/`);
              return (
                <PublicLink
                  key={href}
                  href={href}
                  onClick={menu.close}
                  {...stylex.props(
                    shell.link,
                    objectMarker,
                    foundation.focus,
                    current && shell.current,
                  )}
                  aria-current={current ? "page" : undefined}
                >
                  <Magnetic>
                    {label}
                    <span
                      aria-hidden="true"
                      {...stylex.props(shell.dot, current && shell.currentDot)}
                    />
                  </Magnetic>
                </PublicLink>
              );
            })}
        </nav>
      </div>
      <button
        type="button"
        aria-label="Terminal"
        title="Terminal"
        aria-haspopup="dialog"
        onClick={() => {
          menu.close();
          setTerminalOpen(true);
        }}
        {...stylex.props(shell.link, styles.terminal, foundation.focus)}
      >
        <Magnetic compact>
          <SquareTerminal size={22} strokeWidth={1.75} aria-hidden />
        </Magnetic>
      </button>
    </>
  );
}
