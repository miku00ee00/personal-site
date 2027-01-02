"use client";

import { createContext } from "react";

export const AuthContext = createContext<boolean | null>(null);
AuthContext.displayName = "AuthContext";
