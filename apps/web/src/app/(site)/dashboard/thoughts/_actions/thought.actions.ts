"use server";

import * as Effect from "effect/Effect";

import { requireAuth } from "#/services/auth/session.service";
import {
  deleteContent,
  queryContent,
  saveContent,
  setContentStatus,
} from "#dashboard/services/content.service";
import { thoughts } from "#db/db.table";
import { runApp } from "#modules/app.layer";
import type {
  ContentInput,
  StatusChange,
} from "#modules/content/content.schema";

export const queryThought = async (key: string) =>
  requireAuth.pipe(Effect.andThen(queryContent(thoughts, key)), runApp);

export const saveThought = async (input: ContentInput) =>
  requireAuth.pipe(Effect.andThen(saveContent(thoughts, input)), runApp);

export const deleteThought = async (key: string) =>
  requireAuth.pipe(Effect.andThen(deleteContent(thoughts, key)), runApp);

export const setThoughtStatus = async (input: StatusChange) =>
  requireAuth.pipe(Effect.andThen(setContentStatus(thoughts, input)), runApp);
