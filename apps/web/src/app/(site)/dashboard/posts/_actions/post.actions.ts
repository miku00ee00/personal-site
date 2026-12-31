"use server";

import * as Effect from "effect/Effect";

import { requireAuth } from "#/services/auth/session.service";
import {
  deleteContent,
  queryContent,
  saveContent,
  setContentStatus,
} from "#dashboard/services/content.service";
import { posts } from "#db/db.table";
import { runApp } from "#modules/app.layer";
import type {
  ContentInput,
  StatusChange,
} from "#modules/content/content.schema";

export const queryPost = async (key: string) =>
  requireAuth.pipe(Effect.andThen(queryContent(posts, key)), runApp);

export const savePost = async (input: ContentInput) =>
  requireAuth.pipe(Effect.andThen(saveContent(posts, input)), runApp);

export const deletePost = async (key: string) =>
  requireAuth.pipe(Effect.andThen(deleteContent(posts, key)), runApp);

export const setPostStatus = async (input: StatusChange) =>
  requireAuth.pipe(Effect.andThen(setContentStatus(posts, input)), runApp);
