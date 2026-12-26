import * as stylex from "@stylexjs/stylex";
import type { Metadata, Viewport } from "next";

import { CONFIG_KEYS } from "#modules/config";
import { queryConfig } from "#modules/config/config.service";
import { ModalProvider } from "#site/components/ui/modal/modal-provider.component";
import { media } from "#site/design/tokens/layout.stylex";
import { font } from "#site/design/tokens/typography.stylex";

import { Nav } from "./_components/navigation/nav.component";
import { NavigationProvider, ModalOptions } from "./layout.client";

interface LayoutProps {
  children: React.ReactNode;
}

export const instant = false;

export const viewport: Viewport = { interactiveWidget: "resizes-content" };

export const generateMetadata = async (): Promise<Metadata> => {
  const site = await queryConfig(CONFIG_KEYS.SITE);
  return {
    title: site.title,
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

const DashboardLayout = ({ children }: Readonly<LayoutProps>) => {
  return (
    <div {...stylex.props(styles.layout)}>
      <ModalProvider>
        <ModalOptions />
        <NavigationProvider>
          <Nav />
          {children}
        </NavigationProvider>
      </ModalProvider>
    </div>
  );
};

export default DashboardLayout;
