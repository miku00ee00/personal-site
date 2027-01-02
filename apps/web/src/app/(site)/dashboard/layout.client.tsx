"use client";

import { useRef, type ReactNode } from "react";

import {
  DashboardNavigationContext,
  type NavigationGuard,
} from "./_components/navigation/navigation-context.const";

export function NavigationProvider({
  children,
}: Readonly<{ children: ReactNode }>) {
  const guard = useRef<NavigationGuard | null>(null);
  const allowNavigation = () => guard.current?.() ?? true;
  const registerGuard = (next: NavigationGuard) => {
    guard.current = next;
    return () => {
      if (guard.current === next) guard.current = null;
    };
  };
  return (
    <DashboardNavigationContext value={{ allowNavigation, registerGuard }}>
      {children}
    </DashboardNavigationContext>
  );
}
