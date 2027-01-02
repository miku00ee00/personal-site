"use client";

import { createContext, use, type ReactNode } from "react";

const AuthContext = createContext<Promise<boolean> | null>(null);

export const AuthProvider = ({
  authenticated,
  children,
}: Readonly<{ authenticated: Promise<boolean>; children: ReactNode }>) => (
  <AuthContext value={authenticated}>{children}</AuthContext>
);

export const useAuthenticated = () => {
  const authenticated = use(AuthContext);
  if (!authenticated) throw new Error("useAuthenticated requires AuthProvider");
  return use(authenticated);
};
