import { S3Client } from "@aws-sdk/client-s3";

import type { ENV } from "#env/env.service";

export const createS3Client = (env: typeof ENV, endpoint = env.S3_ENDPOINT) =>
  new S3Client({
    endpoint,
    region: env.S3_REGION,
    forcePathStyle: env.S3_FORCE_PATH_STYLE,
    credentials: {
      accessKeyId: env.S3_ACCESS_KEY_ID,
      secretAccessKey: env.S3_SECRET_ACCESS_KEY,
    },
    requestChecksumCalculation: "WHEN_REQUIRED",
  });
