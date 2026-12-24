"use client";

import { useCallback, useRef, type ReactNode } from "react";

import {
  NavigationContext,
  type NavigationGuard,
} from "../../_hooks/dashboard-navigation.hook";

export function DashboardNavigationProvider({
  children,
}: Readonly<{ children: ReactNode }>) {
  const guard = useRef<NavigationGuard | null>(null);
  const allowNavigation = useCallback(() => guard.current?.() ?? true, []);
  const registerGuard = useCallback((next: NavigationGuard) => {
    guard.current = next;
    return () => {
      if (guard.current === next) guard.current = null;
    };
  }, []);
  return (
    <NavigationContext value={{ allowNavigation, registerGuard }}>
      {children}
    </NavigationContext>
  );
}
