"use client";

import { useCallback, useEffect, useRef, type ReactNode } from "react";

import {
  MODAL_ANCHOR,
  MODAL_BOUNDARY,
} from "#site/components/ui/modal/modal.const";
import { useModal } from "#site/components/ui/modal/modal.hook";

import {
  NavigationContext,
  type NavigationGuard,
} from "./_hooks/navigation.hook";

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
    <NavigationContext value={{ allowNavigation, registerGuard }}>
      {children}
    </NavigationContext>
  );
}

export function ModalOptions() {
  const { setDefaultOptions } = useModal();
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
