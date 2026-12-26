"use client";
import * as stylex from "@stylexjs/stylex";
import * as motion from "framer-motion/m";
import { useState, type ReactNode } from "react";

import { ThemeToggle } from "#site/components/theme/theme-toggle.component";

import { HomeSignature } from "./_components/layout/home-signature.component";
import { useMenu } from "./_components/layout/menu.hook";
import { Nav } from "./_components/layout/nav.component";
import { usePageScroll } from "./_components/layout/page-scroll.hook";
import { shell } from "./_components/layout/public-shell.style";
import { ViewportOverlayContext } from "./_components/layout/viewport-overlay.component";
import { usePublicNavigation } from "./_components/page-transition/page-transition.component";
import { NavRecord } from "./_components/record-player/nav-record.component";
import { foundation } from "./_design/foundation.style";

export function PublicShell({
  author,
  children,
}: Readonly<{ author: string; children: ReactNode }>) {
  const { pathname, entryDuration, content, active } = usePublicNavigation();
  const home = pathname === "/";
  const menu = useMenu(pathname);
  const [overlayRoot, setOverlayRoot] = useState<HTMLDivElement | null>(null);
  const scroll = usePageScroll(active, home);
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
                (menu.open || menu.musicOpen) && shell.headerMenu,
              )}
            >
              <HomeSignature author={author} current={home} />
              <NavRecord home={home} menu={menu} />
              <Nav pathname={pathname} menu={menu} />
              <ThemeToggle xstyle={shell.themeToggle} />
            </div>
          </header>
          <motion.main
            id="public-main"
            tabIndex={-1}
            {...stylex.props(shell.main)}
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
          <div ref={setOverlayRoot} data-viewport-overlays />
        </div>
      </div>
    </ViewportOverlayContext>
  );
}
