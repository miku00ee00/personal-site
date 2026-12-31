import "server-only";
import {
  DeleteObjectCommand,
  GetObjectCommand,
  HeadObjectCommand,
  ListObjectsV2Command,
  PutObjectCommand,
  S3Client,
  S3ServiceException,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";

import { Env } from "#env/env.layer";

export class S3 extends Context.Service<S3>()("S3", {
  make: Effect.gen(function* () {
    const env = yield* Env;
    const acquireClient = (endpoint: string) =>
      Effect.acquireRelease(
        Effect.sync(
          () =>
            new S3Client({
              endpoint,
              region: env.S3_REGION,
              forcePathStyle: env.S3_FORCE_PATH_STYLE,
              credentials: {
                accessKeyId: env.S3_ACCESS_KEY_ID,
                secretAccessKey: env.S3_SECRET_ACCESS_KEY,
              },
              requestChecksumCalculation: "WHEN_REQUIRED",
            }),
        ),
        (client) => Effect.sync(() => client.destroy()),
      );

    const bucket = env.S3_BUCKET;
    const client = yield* acquireClient(env.S3_ENDPOINT);
    const signer = env.S3_PRESIGN_ENDPOINT
      ? yield* acquireClient(env.S3_PRESIGN_ENDPOINT)
      : client;

    const object = (key: string) => ({ Bucket: bucket, Key: key });

    return {
      getPublicUrl: (key: string) =>
        `${env.S3_PUBLIC_URL}/${key.split("/").map(encodeURIComponent).join("/")}`,

      headObject: (key: string) =>
        S3.request((abortSignal) =>
          client.send(new HeadObjectCommand(object(key)), { abortSignal }),
        ).pipe(
          Effect.catchIf(
            (error) =>
              error instanceof S3ServiceException &&
              error.$metadata.httpStatusCode === 404,
            () => Effect.succeed(null),
          ),
        ),

      listObjects: (prefix: string, cursor?: string, limit = 30) =>
        S3.request((abortSignal) =>
          client.send(
            new ListObjectsV2Command({
              Bucket: bucket,
              Prefix: prefix,
              Delimiter: "/",
              MaxKeys: limit,
              ContinuationToken: cursor,
            }),
            { abortSignal },
          ),
        ),

      // A caller may reject an object by size before consuming its stream.
      getObject: (key: string) =>
        Effect.acquireRelease(
          S3.request((abortSignal) =>
            client.send(new GetObjectCommand(object(key)), { abortSignal }),
          ),
          ({ Body }) =>
            Effect.sync(() => {
              if (Body && "destroy" in Body) Body.destroy();
            }),
          { interruptible: true },
        ),

      putObject: (
        key: string,
        body: Uint8Array,
        options: {
          contentType?: string;
          createOnly?: boolean;
        },
      ) =>
        S3.request((abortSignal) =>
          client.send(
            new PutObjectCommand({
              ...object(key),
              Body: body,
              ContentType: options.contentType,
              ContentLength: body.byteLength,
              IfNoneMatch: options.createOnly ? "*" : undefined,
            }),
            { abortSignal },
          ),
        ),

      deleteObject: (key: string) =>
        S3.request((abortSignal) =>
          client.send(new DeleteObjectCommand(object(key)), { abortSignal }),
        ),

      deleteCreatedObject: (key: string, etag: string) =>
        S3.request((abortSignal) =>
          client.send(
            new DeleteObjectCommand({ ...object(key), IfMatch: etag }),
            { abortSignal },
          ),
        ),

      getSignedUploadUrl: (key: string, size: number, type: string) =>
        S3.request(() =>
          getSignedUrl(
            signer,
            new PutObjectCommand({
              ...object(key),
              IfNoneMatch: "*",
              ContentLength: size,
              ContentType: type,
            }),
            {
              expiresIn: 15 * 60,
              signableHeaders: new Set(["content-type", "if-none-match"]),
            },
          ),
        ),
    };
  }),
}) {
  private static readonly request = <A>(
    execute: (signal: AbortSignal) => Promise<A>,
  ): Effect.Effect<A, Error> =>
    Effect.tryPromise({
      try: execute,
      catch: (cause) =>
        cause instanceof Error
          ? cause
          : new Error("S3 request failed.", { cause }),
    });

  static readonly layer = Layer.effect(this, this.make);
}
