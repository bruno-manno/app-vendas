import { PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { getStorageEnv } from "@/lib/env";

export function isObjectStorageConfigured(): boolean {
  const e = getStorageEnv();
  return Boolean(e.bucket && e.accessKey && e.secretKey && e.publicUrl);
}

/**
 * Uploads bytes to S3-compatible storage (AWS S3, Cloudflare R2, MinIO, etc.).
 * Returns the public URL (STORAGE_PUBLIC_URL + key).
 */
export async function putPublicObject(
  key: string,
  body: Buffer,
  contentType: string,
): Promise<string> {
  const e = getStorageEnv();
  if (!e.bucket || !e.accessKey || !e.secretKey || !e.publicUrl) {
    throw new Error("STORAGE_NOT_CONFIGURED");
  }

  const client = new S3Client({
    region: e.region || "us-east-1",
    endpoint: e.endpoint || undefined,
    credentials: {
      accessKeyId: e.accessKey,
      secretAccessKey: e.secretKey,
    },
    ...(e.endpoint ? { forcePathStyle: true as const } : {}),
  });

  await client.send(
    new PutObjectCommand({
      Bucket: e.bucket,
      Key: key,
      Body: body,
      ContentType: contentType,
    }),
  );

  return `${e.publicUrl.replace(/\/$/, "")}/${key}`;
}
