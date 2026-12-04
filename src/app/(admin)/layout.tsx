import * as stylex from "@stylexjs/stylex";
import { SpeedInsights } from "@vercel/speed-insights/next";
import { Agentation } from "agentation";
import { Provider } from "jotai/react";
import type { Metadata } from "next";

import ThemeScript from "#components/shared/theme-script.component";
import ThemeSync from "#components/shared/theme-sync.component";
import ToastProvider from "#components/shared/toast-provider.component";
import { ImageViewer } from "#components/ui/image-viewer.component";
import ModalProvider from "#components/ui/modal-provider.component";
import { MODAL_ANCHOR } from "#components/ui/modal.const";
import { adminRoot } from "#design/admin-root.style";
import { lightThemeClasses } from "#design/theme.helper";
import { defaultDictionary } from "#lib/shared/dictionary/dictionary.const";

import "./reset.css";
import "#design/stylex.css";

interface LayoutProps {
  children: React.ReactNode;
}

export const instant = false;

export const metadata: Metadata = {
  title: defaultDictionary.meta.siteTitle,
  robots: { index: false },
  description: defaultDictionary.meta.siteDescription,
  icons: {
    icon: [{ url: "/icon.svg", type: "image/svg+xml" }],
    shortcut: "/icon.svg",
    apple: "/icon.svg",
  },
};

const RootLayout = ({ children }: Readonly<LayoutProps>) => {
  return (
    <html
      suppressHydrationWarning
      lang="en"
      className={[
        stylex.props(adminRoot.document).className,
        ...lightThemeClasses,
      ].join(" ")}
    >
      <head>
        <ThemeScript />
      </head>
      <body style={{ anchorName: MODAL_ANCHOR.BODY }}>
        <Provider>
          <ThemeSync />
          <ModalProvider>
            <ToastProvider />
            <SpeedInsights />
            <ImageViewer>{children}</ImageViewer>
          </ModalProvider>
        </Provider>
        {process.env.NODE_ENV === "development" && <Agentation />}
      </body>
    </html>
  );
};

export default RootLayout;
