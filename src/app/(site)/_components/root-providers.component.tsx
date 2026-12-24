"use client";

import { LazyMotion, domAnimation } from "framer-motion";
import { Provider } from "jotai/react";
import type { ReactNode } from "react";

import ThemeSync from "#site/components/theme/theme-sync.component";

import ToastProvider from "./toast-provider.component";

export default function RootProviders({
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
