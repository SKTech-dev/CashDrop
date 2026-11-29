import "server-only";

import { randomUUID } from "node:crypto";
import {
  DeleteObjectCommand,
  GetObjectCommand,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { storedObjects } from "@/db/schema";

export type ObjectStoreProvider = "postgres" | "s3";

export const OBJECT_KEY_REGEX = /^[a-f0-9-]{36}\.(jpg|png|webp)$/;
const DATA_URI_PARSE_REGEX =
  /^data:(image\/(jpeg|jpg|png|webp));base64,([A-Za-z0-9+/=]+)$/i;
const MAX_UPLOAD_BYTES = 350 * 1024;

let cachedS3Client: S3Client | null = null;

function getRawS3Config() {
  const endpoint =
    process.env.S3_ENDPOINT?.trim() ||
    process.env.AWS_ENDPOINT_URL_S3?.trim() ||
    "";
  const region =
    process.env.S3_REGION?.trim() ||
    process.env.AWS_REGION?.trim() ||
    "auto";
  const bucket = process.env.S3_BUCKET?.trim() || "uploads";
  const accessKeyId =
    process.env.S3_ACCESS_KEY_ID?.trim() ||
    process.env.AWS_ACCESS_KEY_ID?.trim() ||
    "";
  const secretAccessKey =
    process.env.S3_SECRET_ACCESS_KEY?.trim() ||
    process.env.AWS_SECRET_ACCESS_KEY?.trim() ||
    "";
  const publicBaseUrl = process.env.S3_PUBLIC_BASE_URL?.trim() || "";

  return {
    endpoint,
    region,
    bucket,
    accessKeyId,
    secretAccessKey,
    publicBaseUrl,
  };
}

export function getObjectStoreProvider(): ObjectStoreProvider {
  const raw = process.env.OBJECT_STORE_PROVIDER?.trim().toLowerCase();
  if (raw === "s3" || raw === "neon") {
    return "s3";
  }
  if (raw === "postgres") {
    return "postgres";
  }
  const cfg = getRawS3Config();
  return cfg.endpoint && cfg.accessKeyId && cfg.secretAccessKey
    ? "s3"
    : "postgres";
}

function getS3Config() {
  const cfg = getRawS3Config();
  if (!cfg.bucket || !cfg.accessKeyId || !cfg.secretAccessKey) {
    throw new Error(
      "Neon Object Storage ('s3') selected, but S3_BUCKET / AWS_ACCESS_KEY_ID / AWS_SECRET_ACCESS_KEY is missing."
    );
  }
  return cfg;
}

function getS3Client(): S3Client {
  if (cachedS3Client) {
    return cachedS3Client;
  }
  const cfg = getS3Config();
  cachedS3Client = new S3Client({
    region: cfg.region,
    endpoint: cfg.endpoint || undefined,
    // Neon Object Storage requires path-style addressing with SigV4.
    forcePathStyle: true,
    credentials: {
      accessKeyId: cfg.accessKeyId,
      secretAccessKey: cfg.secretAccessKey,
    },
  });
  return cachedS3Client;
}

export function isValidObjectKey(key: string): boolean {
  return OBJECT_KEY_REGEX.test(key);
}

export function parseImageDataUri(dataUrl: string): {
  buffer: Buffer;
  contentType: string;
  ext: "jpg" | "png" | "webp";
} {
  const match = DATA_URI_PARSE_REGEX.exec(dataUrl.trim());
  if (!match) {
    throw new Error(
      "Invalid image data URI. Only JPEG, PNG, and WebP base64 uploads are supported."
    );
  }

  const rawContentType = match[1].toLowerCase();
  const subtype = match[2].toLowerCase();
  const base64Payload = match[3];
  const buffer = Buffer.from(base64Payload, "base64");

  if (buffer.length === 0 || buffer.length > MAX_UPLOAD_BYTES) {
    throw new Error(
      "Uploaded image exceeds 350KB binary limit. Please re-upload a smaller photo."
    );
  }

  const ext: "jpg" | "png" | "webp" =
    subtype === "png" ? "png" : subtype === "webp" ? "webp" : "jpg";
  const contentType =
    rawContentType === "image/jpg" ? "image/jpeg" : rawContentType;

  return { buffer, contentType, ext };
}

export async function uploadCollateralImageFromDataUrl(
  dataUrl: string
): Promise<{ key: string; url: string }> {
  const { buffer, contentType, ext } = parseImageDataUri(dataUrl);
  const key = `${randomUUID()}.${ext}`;
  const provider = getObjectStoreProvider();

  if (provider === "s3") {
    const cfg = getS3Config();
    const client = getS3Client();
    await client.send(
      new PutObjectCommand({
        Bucket: cfg.bucket,
        Key: key,
        Body: buffer,
        ContentType: contentType,
        CacheControl: "private, max-age=31536000, immutable",
      })
    );

    const url = cfg.publicBaseUrl
      ? `${cfg.publicBaseUrl.replace(/\/+$/, "")}/${key}`
      : `/api/objects/${key}`;

    return { key, url };
  }

  const db = getDb();
  await db.insert(storedObjects).values({
    key,
    contentType,
    sizeBytes: buffer.length,
    data: buffer,
  });

  return { key, url: `/api/objects/${key}` };
}

export async function getStoredObject(key: string): Promise<{
  data: Buffer;
  contentType: string;
  sizeBytes: number;
} | null> {
  if (!isValidObjectKey(key)) {
    return null;
  }

  const provider = getObjectStoreProvider();

  if (provider === "s3") {
    try {
      const cfg = getS3Config();
      const client = getS3Client();
      const result = await client.send(
        new GetObjectCommand({
          Bucket: cfg.bucket,
          Key: key,
        })
      );
      if (!result.Body) {
        return null;
      }
      const bytes = await result.Body.transformToByteArray();
      const buffer = Buffer.from(bytes);
      return {
        data: buffer,
        contentType: result.ContentType || "application/octet-stream",
        sizeBytes: buffer.length,
      };
    } catch {
      return null;
    }
  }

  const db = getDb();
  const [row] = await db
    .select({
      data: storedObjects.data,
      contentType: storedObjects.contentType,
      sizeBytes: storedObjects.sizeBytes,
    })
    .from(storedObjects)
    .where(eq(storedObjects.key, key));

  if (!row) {
    return null;
  }

  return {
    data: row.data,
    contentType: row.contentType,
    sizeBytes: row.sizeBytes,
  };
}

export async function deleteStoredObject(key: string): Promise<void> {
  if (!isValidObjectKey(key)) {
    return;
  }

  const provider = getObjectStoreProvider();

  if (provider === "s3") {
    const cfg = getS3Config();
    const client = getS3Client();
    await client.send(
      new DeleteObjectCommand({
        Bucket: cfg.bucket,
        Key: key,
      })
    );
    return;
  }

  const db = getDb();
  await db.delete(storedObjects).where(eq(storedObjects.key, key));
}
