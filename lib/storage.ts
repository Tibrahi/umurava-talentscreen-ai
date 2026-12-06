import { randomUUID } from "node:crypto";
import { GetObjectCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";

let client: S3Client | undefined;
function getClient() {
  const region = process.env.S3_REGION;
  const bucket = process.env.S3_BUCKET;
  if (!region || !bucket || !process.env.S3_ACCESS_KEY_ID || !process.env.S3_SECRET_ACCESS_KEY) {
    throw new Error("S3 storage is not configured. Set S3_BUCKET, S3_REGION, S3_ACCESS_KEY_ID, and S3_SECRET_ACCESS_KEY.");
  }
  client ??= new S3Client({ region, ...(process.env.S3_ENDPOINT ? { endpoint: process.env.S3_ENDPOINT, forcePathStyle: true } : {}), credentials: { accessKeyId: process.env.S3_ACCESS_KEY_ID, secretAccessKey: process.env.S3_SECRET_ACCESS_KEY } });
  return { client, bucket };
}

export async function storeResume(file: File, body: Buffer) {
  const { client: s3, bucket } = getClient();
  const safeName = file.name.normalize("NFKD").replace(/[^a-zA-Z0-9._-]+/g, "-").slice(-120) || "resume.pdf";
  const key = `resumes/${randomUUID()}/${safeName}`;
  await s3.send(new PutObjectCommand({ Bucket: bucket, Key: key, Body: body, ContentType: file.type || "application/pdf", ServerSideEncryption: "AES256" }));
  return key;
}

export async function storeProfileImage(userId: string, kind: "avatar" | "cover", file: File, body: Buffer) {
  const { client: s3, bucket } = getClient();
  const extension = file.type === "image/png" ? "png" : file.type === "image/webp" ? "webp" : "jpg";
  const key = `profiles/${userId}/${kind}-${randomUUID()}.${extension}`;
  await s3.send(new PutObjectCommand({ Bucket: bucket, Key: key, Body: body, ContentType: file.type, ServerSideEncryption: "AES256" }));
  return key;
}

export async function readResume(key: string) {
  const { client: s3, bucket } = getClient();
  const result = await s3.send(new GetObjectCommand({ Bucket: bucket, Key: key }));
  if (!result.Body) throw new Error("Resume file is empty or unavailable.");
  return { body: result.Body.transformToWebStream(), contentType: result.ContentType ?? "application/pdf" };
}

export async function readResumeBytes(key: string) {
  const { client: s3, bucket } = getClient();
  const result = await s3.send(new GetObjectCommand({ Bucket: bucket, Key: key }));
  if (!result.Body) throw new Error("Resume file is empty or unavailable.");
  return { body: Buffer.from(await result.Body.transformToByteArray()), contentType: result.ContentType ?? "application/pdf" };
}
