"use client";

import { use, type Context } from "react";

export const useRequiredContext = <T>(context: Context<T | null>) => {
  const value = use(context);
  if (value === null) {
    throw new Error(`Missing provider for ${context.displayName ?? "Context"}`);
  }
  return value;
};
