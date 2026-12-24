import * as stylex from "@stylexjs/stylex";
import { ArrowLeft } from "lucide-react";
import type { ReactNode } from "react";

import ThemeToggle from "#components/shared/theme-toggle.component";
import { Magnetic } from "#components/ui/magnetic.component";
import { color } from "#design/tokens/color.stylex";
import { media, shape, space } from "#design/tokens/layout.stylex";
import { font } from "#design/tokens/typography.stylex";
import { defaultDictionary } from "#lib/shared/dictionary/dictionary.const";
import { ROUTES } from "#lib/shared/routes/routes.const";

const styles = stylex.create({
  layout: {
    minHeight: "100dvh",
    display: "grid",
    gridTemplateRows: "minmax(80px, 1fr) auto minmax(80px, 1fr)",
    gridTemplateColumns: "minmax(0, 1fr)",
    backgroundImage: `radial-gradient(ellipse at 50% 44%, ${color.warmGlow}, ${color.warmWash} 36%, transparent 70%), radial-gradient(${color.texture} 0.6px, transparent 0.6px)`,
    backgroundSize: "min(1150px, 125vw) 100%, 5px 5px",
    backgroundPosition: "center, left top",
    backgroundRepeat: "no-repeat, repeat",
  },
  toolbar: {
    alignSelf: "start",
    height: shape.header,
    paddingInline: { default: space.xl, [media.phone]: space.md },
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
  },
  home: {
    display: "inline-flex",
    alignItems: "center",
    gap: space.xs,
    minHeight: shape.touch,
    color: { default: color.text, ":hover": color.secondary },
    fontFamily: font.mono,
    fontSize: { default: font.bodySize, [media.phone]: font.small },
    textDecoration: "none",
    outlineOffset: space.xxs,
  },
});

const AuthLayout = ({ children }: Readonly<{ children: ReactNode }>) => (
  <div {...stylex.props(styles.layout)}>
    <header {...stylex.props(styles.toolbar)}>
      <a href={ROUTES.HOME} {...stylex.props(styles.home)}>
        <Magnetic>
          <ArrowLeft size={17} aria-hidden />
          {defaultDictionary.errorPage.backHome}
        </Magnetic>
      </a>
      <ThemeToggle />
    </header>
    {children}
  </div>
);

export default AuthLayout;
