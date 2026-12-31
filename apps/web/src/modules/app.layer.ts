import "server-only";
import process from "node:process";

import * as FetchHttpClient from "effect/http/FetchHttpClient";
import * as Layer from "effect/Layer";
import * as ManagedRuntime from "effect/ManagedRuntime";

import { Database } from "#db/db.layer";
import { Env } from "#env/env.layer";
import { S3 } from "#s3/s3.service";

export { Database, Env, S3 };
export { getJson } from "./http";
export type { ServerEnv } from "#env/env.layer";

const L0 = Env.layer(process.env);
const L1 = Layer.mergeAll(Database.layer(), S3.layer, FetchHttpClient.layer);

export const app = ManagedRuntime.make(L1.pipe(Layer.provideMerge(L0)));

export const runApp = app.runPromise;
