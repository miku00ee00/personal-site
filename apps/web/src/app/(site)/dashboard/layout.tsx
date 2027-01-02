import * as stylex from "@stylexjs/stylex";
import type { Metadata, Viewport } from "next";

import { getSite } from "#app/_queries";
import { media } from "#site/design/tokens/layout.stylex";
import { font } from "#site/design/tokens/typography.stylex";

import { Nav } from "./_components/navigation/nav.component";

export const instant = false;

export const viewport: Viewport = { interactiveWidget: "resizes-content" };

export const generateMetadata = async (): Promise<Metadata> => {
  const site = await getSite();
  return {
    robots: { index: false },
    description: site.description,
  };
};

const styles = stylex.create({
  layout: {
    display: "flex",
    flexDirection: { default: "row", [media.tablet]: "column" },
    height: "100dvh",
    width: "100%",
    fontSize: font.bodySize,
  },
});

export default function Layout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <div {...stylex.props(styles.layout)}>
      <Nav />
      {children}
    </div>
  );
}
