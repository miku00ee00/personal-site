import * as stylex from "@stylexjs/stylex";
import type { Metadata, Viewport } from "next";

import { queryConfig } from "#lib/server/config/config.service";
import { CONFIG_KEYS } from "#lib/shared/config";
import ModalProvider from "#site/components/ui/modal/modal-provider.component";
import { media } from "#site/design/tokens/layout.stylex";
import { font } from "#site/design/tokens/typography.stylex";

import DashboardModalOptions from "./_components/dashboard-modal-options.component";
import DashboardNav from "./_components/layout/dashboard-nav.component";
import { DashboardNavigationProvider } from "./_components/layout/dashboard-navigation.component";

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
        <DashboardModalOptions />
        <DashboardNavigationProvider>
          <DashboardNav />
          {children}
        </DashboardNavigationProvider>
      </ModalProvider>
    </div>
  );
};

export default DashboardLayout;
