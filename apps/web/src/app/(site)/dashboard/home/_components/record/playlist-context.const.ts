"use client";

import { createContext } from "react";

import type { AudioTrack } from "#modules/audio/audio.schema";

export const PlaylistContext = createContext<Promise<
  readonly AudioTrack[]
> | null>(null);
PlaylistContext.displayName = "PlaylistContext";
