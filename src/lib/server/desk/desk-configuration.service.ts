import "server-only";
import { cacheLife, cacheTag } from "next/cache";

import {
  deskConfigurationSchema,
  type DeskConfiguration,
} from "#lib/shared/desk/desk-configuration.schema";
import { defaultDeskConfiguration } from "#lib/shared/desk/desk-defaults.const";

import { requireAdmin } from "../auth/session.service";
import { db } from "../db/db.instance";
import { configs } from "../db/db.table";
import { readConfig } from "./config.service";

const key = "desk.configuration";
export const deskConfigurationTag = "desk:configuration";
const readConfiguration = async (): Promise<DeskConfiguration> => {
  const value = await readConfig(key);
  return value === undefined
    ? defaultDeskConfiguration
    : deskConfigurationSchema.parse(value);
};
export const readPublicDeskConfiguration = async () => {
  "use cache";
  cacheLife("hours");
  cacheTag(deskConfigurationTag);
  return readConfiguration();
};
export const readAdminDeskConfiguration = async () => {
  await requireAdmin();
  return readConfiguration();
};
export const saveDeskConfiguration = async (value: DeskConfiguration) => {
  await db
    .insert(configs)
    .values({ key, value })
    .onConflictDoUpdate({ target: configs.key, set: { value } });
  return value;
};
