import "server-only";
import { ENV } from "#env/env.service";

import { createS3Client } from "./s3.factory";

export const s3 = createS3Client(ENV);
export const bucket = ENV.S3_BUCKET;
