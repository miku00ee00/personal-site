"use client";

import { createContext } from "react";

import type { Entry, Statistics } from "#terminal/helpers/filesystem.type";

type Directory = Readonly<{ files: readonly Entry[]; stats: Statistics }>;
export const DirectoryContext = createContext<Directory | null>(null);
DirectoryContext.displayName = "DirectoryContext";
