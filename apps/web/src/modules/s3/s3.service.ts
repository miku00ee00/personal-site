import "server-only";
import {
  DeleteObjectCommand,
  GetObjectCommand,
  HeadObjectCommand,
  ListObjectsV2Command,
  PutObjectCommand,
  S3ServiceException,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

import { ENV } from "#env/env.service";

import { bucket, s3, uploadSigner } from "./s3.instance";

/**
 * Upload signatures expire after 15 minutes.
 */
const SIGNED_URL_EXPIRES_IN = 15 * 60;

/**
 * Creates the parameters for an S3 object operation.
 */
const objectParams = (key: string) => ({ Bucket: bucket, Key: key });

export const getPublicUrl = (key: string) =>
  `${ENV.S3_PUBLIC_URL}/${key.split("/").map(encodeURIComponent).join("/")}`;

/**
 * Retrieves metadata for an object in the S3 bucket.
 * @returns The metadata for the object, or null if it doesn't exist.
 */
export const headObject = async (key: string) => {
  try {
    return await s3.send(new HeadObjectCommand(objectParams(key)));
  } catch (error) {
    if (
      error instanceof S3ServiceException &&
      error.$metadata.httpStatusCode === 404
    )
      return null;
    throw error;
  }
};

export const listObjects = (prefix: string, cursor?: string, limit = 30) =>
  s3.send(
    new ListObjectsV2Command({
      Bucket: bucket,
      Prefix: prefix,
      Delimiter: "/",
      MaxKeys: limit,
      ContinuationToken: cursor,
    }),
  );

export const getObject = (key: string, signal?: AbortSignal) =>
  s3.send(new GetObjectCommand(objectParams(key)), { abortSignal: signal });

export const putObject = (
  key: string,
  body: Uint8Array,
  options: {
    contentType?: string;
    createOnly?: boolean;
    signal?: AbortSignal;
  },
) =>
  s3.send(
    new PutObjectCommand({
      ...objectParams(key),
      Body: body,
      ContentType: options.contentType,
      ContentLength: body.byteLength,
      IfNoneMatch: options.createOnly ? "*" : undefined,
    }),
    { abortSignal: options.signal },
  );

export const deleteObject = (key: string) =>
  s3.send(new DeleteObjectCommand(objectParams(key)));

export const getSignedUploadUrl = (key: string, size: number, type: string) =>
  getSignedUrl(
    uploadSigner,
    new PutObjectCommand({
      ...objectParams(key),
      IfNoneMatch: "*",
      ContentLength: size,
      ContentType: type,
    }),
    {
      expiresIn: SIGNED_URL_EXPIRES_IN,
      signableHeaders: new Set(["content-type", "if-none-match"]),
    },
  );

export const deleteCreatedObject = (key: string, etag: string) =>
  s3.send(new DeleteObjectCommand({ ...objectParams(key), IfMatch: etag }));
