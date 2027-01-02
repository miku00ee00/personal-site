"use client";

import { useCallback, useEffect, useRef, type ReactNode } from "react";

import { useRequiredContext } from "#hooks/required-context.hook";
import {
  MODAL_ANCHOR,
  MODAL_BOUNDARY,
} from "#site/components/ui/modal/modal.const";
import { ModalContext } from "#site/components/ui/modal/modal.hook";

import {
  DashboardNavigationContext,
  type NavigationGuard,
} from "./_components/navigation/navigation-context.const";

export function NavigationProvider({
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
    <DashboardNavigationContext value={{ allowNavigation, registerGuard }}>
      {children}
    </DashboardNavigationContext>
  );
}

export function ModalOptions() {
  const { setDefaultOptions } = useRequiredContext(ModalContext);
  useEffect(() => {
    setDefaultOptions({
      boundary: MODAL_BOUNDARY.ANCHOR,
      positionAnchor: MODAL_ANCHOR.DASHBOARD,
    });
    return () => {
      setDefaultOptions({
        boundary: MODAL_BOUNDARY.VIEWPORT,
        positionAnchor: MODAL_ANCHOR.BODY,
      });
    };
  }, [setDefaultOptions]);
  return null;
}
