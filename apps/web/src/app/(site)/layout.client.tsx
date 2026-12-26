"use client";

import { LazyMotion, domAnimation } from "framer-motion";
import { Provider } from "jotai/react";
import type { ReactNode } from "react";

import { ThemeSync } from "./_components/theme/theme-sync.component";
import { ToastProvider } from "./_components/toast-provider.component";

export function LayoutProviders({
  children,
}: Readonly<{ children: ReactNode }>) {
  return (
    <Provider>
      <ThemeSync />
      <ToastProvider />
      <LazyMotion features={domAnimation}>{children}</LazyMotion>
    </Provider>
  );
}
