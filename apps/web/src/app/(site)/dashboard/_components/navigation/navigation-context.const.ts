import { createContext } from "react";

export type NavigationGuard = () => boolean;
type Navigation = Readonly<{
  allowNavigation: NavigationGuard;
  registerGuard: (guard: NavigationGuard) => () => void;
}>;

export const DashboardNavigationContext = createContext<Navigation | null>(
  null,
);
DashboardNavigationContext.displayName = "DashboardNavigationContext";
