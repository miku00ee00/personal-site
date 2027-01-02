"use client";
import * as stylex from "@stylexjs/stylex";
import * as motion from "framer-motion/m";
import { useAtom } from "jotai";
import { useLayoutEffect, useState, type ReactNode } from "react";

import { useRequiredContext } from "#hooks/required-context.hook";

import { ReadingLight } from "./_components/desk/desk-lamp.component";
import { RetroComputer } from "./_components/display/retro-computer.component";
import { terminalPanelOpenAtom } from "./_components/display/terminal-panel.atom";
import { HomeSignature } from "./_components/layout/home-signature.component";
import { useMenu } from "./_components/layout/menu.hook";
import { Nav } from "./_components/layout/nav.component";
import { usePageScroll } from "./_components/layout/page-scroll.hook";
import { shell } from "./_components/layout/public-shell.style";
import { ViewportOverlayContext } from "./_components/layout/viewport-overlay.component";
import { PublicNavigationContext } from "./_components/page-transition/page-transition.component";
import { NavRecord } from "./_components/record-player/nav-record.component";
import { Ambient } from "./_components/weather/ambient.component";
import { AppearancePanel } from "./_components/weather/appearance-panel.component";
import { useWeatherAppearance } from "./_components/weather/weather.hook";
import { foundation } from "./_design/foundation.style";
import { publicInk } from "./_design/materials.stylex";

export function PublicShell({ children }: Readonly<{ children: ReactNode }>) {
  const { pathname, entryDuration, content, active } = useRequiredContext(
    PublicNavigationContext,
  );
  const home = pathname === "/";
  const menu = useMenu(pathname);
  const appearance = useWeatherAppearance();
  const [overlayRoot, setOverlayRoot] = useState<HTMLDivElement | null>(null);
  const [terminalOpen, setTerminalOpen] = useAtom(terminalPanelOpenAtom);
  const scroll = usePageScroll(active || terminalOpen, home);
  useLayoutEffect(
    () => () => setTerminalOpen(false),
    [pathname, setTerminalOpen],
  );
  return (
    <ViewportOverlayContext value={overlayRoot}>
      <div {...stylex.props(shell.root, home && shell.home)}>
        <motion.div
          data-scroll-progress=""
          aria-hidden="true"
          {...stylex.props(shell.progress, !scroll.scrollable && shell.hidden)}
          style={{ scaleX: scroll.progress }}
        />
        <a
          {...stylex.props(shell.skip, foundation.focus)}
          href="#public-main"
          tabIndex={active ? -1 : undefined}
          aria-hidden={active}
        >
          Skip to content
        </a>
        <div
          ref={content}
          {...stylex.props(shell.content, home && shell.homeContent)}
        >
          <header
            ref={menu.root}
            onPointerEnter={menu.cancelClose}
            onPointerLeave={menu.leave}
            onBlur={menu.blur}
            {...stylex.props(shell.header)}
          >
            <div
              {...stylex.props(
                shell.headerSurface,
                home && shell.homeHeader,
                scroll.scrolled && shell.headerScrolled,
                menu.expanded && shell.headerMenu,
              )}
            >
              <HomeSignature current={home} />
              <NavRecord home={home} menu={menu} />
              <Nav pathname={pathname} menu={menu} />
              <AppearancePanel menu={menu} scene={appearance.scene} />
            </div>
          </header>
          <Ambient
            theme={appearance.scene}
            reading={!home}
            settings={appearance.settings}
          />
          {!home && <ReadingLight />}
          <motion.main
            id="public-main"
            tabIndex={-1}
            {...stylex.props(shell.main, publicInk)}
            initial={false}
            animate={
              entryDuration
                ? { opacity: [0, 1], y: [20, 0] }
                : { opacity: 1, y: 0 }
            }
            transition={{ duration: entryDuration }}
          >
            {children}
          </motion.main>
          {!home && <RetroComputer />}
          <div ref={setOverlayRoot} data-viewport-overlays />
        </div>
      </div>
    </ViewportOverlayContext>
  );
}
