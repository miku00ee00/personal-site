import { createContext, useContext } from "react";

export type NavigationGuard = () => boolean;
type Navigation = Readonly<{
  allowNavigation: NavigationGuard;
  registerGuard: (guard: NavigationGuard) => () => void;
}>;

export const NavigationContext = createContext<Navigation | null>(null);

export const useDashboardNavigation = () => {
  const value = useContext(NavigationContext);
  if (!value) throw new Error("Dashboard navigation requires its provider.");
  return value;
};
